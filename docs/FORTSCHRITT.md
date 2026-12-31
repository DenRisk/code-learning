# Fortschritt: HTML- und CSS-Kurse

Arbeitsstand für die Erweiterung „HTML- und CSS-Kurse“. Wird nach jedem Arbeitsschritt aktualisiert, damit eine neue Session nahtlos weitermachen kann.
Welche Lektionen fertig sind, zeigt immer aktuell: `npm run status`.

Letzte Aktualisierung: 31. Dezember 2026

## Stand

| Schritt | Status |
|---|---|
| 1. Bestehendes Projekt analysieren | erledigt |
| 2. Kursübersicht (Kategorien, Lektionen, Prioritäten) | erledigt: `src/data/curriculum/html.ts` (8 Kategorien, 42 Lektionen), `css.ts` (12 Kategorien, 76 Lektionen) |
| 3. HTML & CSS in zwei Themen trennen | erledigt |
| 4. Drei bestehende Lektionen nach CSS migrieren | erledigt (Inhalte, Demos, Fortschritt) und auf die volle Struktur gebracht |
| 5. Lektionsstruktur definieren | erledigt: Schema in `src/lib/content.ts`, Anleitung in `docs/LEKTIONEN-SCHREIBEN.md` |
| 6. Generische Lernkomponenten | erledigt (Liste unten) |
| 7. Inhalte nach Kategorien | 77 CSS-, 43 HTML-, 32 Performance- und 38 Accessibility-Lektionen in voller Struktur (Angular-Kurs komplett: 80 von 80 Lektionen fertig und veröffentlicht). Komplett: **alle CSS-Kategorien (77/77)**, **alle Performance-Lektionen (32/32)**, **alle Accessibility-Lektionen (38/38)**, **alle HTML-Lektionen (43/43, die letzten 15 am 23.12.2026 geschrieben und veröffentlicht)** |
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
| `html/html-in-frameworks` | „Was der Parser aus deinem Markup macht“: 10 Fälle plus eigenes Markup, gewollter Baum (XML-Parser) gegen DOM (HTML-Parser), für React echtes `createRoot` + `hydrateRoot` mit `onRecoverableError`; dazu 17 JSX-Props mit gemessenem Attribut/Property; ca. 50 Fälle |
| `html/html-interviewfragen` | 64 Fragen in 7 Bereichen mit Links, 3 Praxisaufgaben; Markup-Check: eigenes HTML in LivePreview, Landmarks/Überschriften/Namen (vereinfacht berechnet), Labels, Button-Typen, Links, Alt-Texte als Checkliste ohne Punkte; ca. 40 Fälle |
| `css/css-interviewfragen` | 46 Fragen in 8 Bereichen, 7 Vergleichstabellen; „Erklär es am lebenden Objekt“: 9 klassische Paare (em/rem, absolute/fixed/sticky, :is/:where …) mit gemessenem Unterschied; ca. 66 Fälle |
| `css/css-vorhersagen` | Vorhersage-Methode in 8 Fragen, 14 Aufgaben; „Erst tippen, dann messen“: Vorschau erscheint erst nach dem Tipp, Ergebnis gemessen (Farbe, Maße, elementFromPoint, Scroll); ca. 90 Fälle |
| `css/css-debugging` | 7 kaputte Layouts mit 5 Diagnose-Werkzeugen (Boxen, Computed-Werte, Vorfahren mit Stacking Context/Scroll-Container/Containing Block, überbreite Elemente, Trefferprüfung), Korrektur wählen und neu messen; ca. 150 Fälle |
| `css/css-architektur-begruenden` | Antwortschema und 4 Szenarien; „Wie robust ist deine Architektur?“: Layers, Scoping, Tokens, Legacy-Position an einer Mini-App, Änderungswünsche (Theme, Fremd-CSS, Überschreiben) gemessen; 91 Fälle |
| `html/html-abschlusstest` | 55 Fragen in 8 Bereichen über 40 HTML-Lektionen, eine Frage pro Seite (seit 23.12.2026, wie beim Angular-Test); 23 mit „Nachgeprüft“-Ausgabe aus festen Snippets (DOMParser, kurz eingehängte Elemente); Auswertung je Bereich mit Wiederholungs-Links, nichts gespeichert; ca. 60 Fälle |
| `css/css-abschlusstest` | 75 Fragen in 12 Bereichen, mindestens eine je CSS-Lektion (außer `css-vorhersagen` und dem Test selbst); 64 mit Ansicht „Messung“ (Sandbox-iframe ohne Skripte); eine Frage pro Seite; Auswertung je Bereich; 59 Fälle |
| `css/flex-wrap` | Zeilen-Messer: eigener Zeilenumbruch und Flex-Auflösung pro Zeile, Zeilenhöhen und align-content gegen Messung, Effekt der letzten Zeile, `wrap balance` (experimentell); 101 Fälle |
| `css/flexbox-aufgaben` | 10 Praxisaufgaben; „Löse die Aufgabe“: eigenes CSS nur in LivePreview (ohne `</style`, `url(`, `@import`, Backslashes), Zielbedingungen gemessen; 114 Fälle |
| `css/grid-linien-bereiche` | grid-template-areas-Editor: eigener Parser nach Spezifikation gegen Urteil des Browsers (CSSOM), Linien und Namen aus gemessenen Spuren, Auflösung von grid-area vorhergesagt und gemessen; ca. 60 Fälle |
| `css/grid-auto-flow-ausrichtung` | Auto-Placement-Labor (sparse/dense, Spans, feste Startlinien) gegen eigene Umsetzung von §8.5, Lücken und DOM- gegen Sichtreihenfolge; Ausrichtungs-Labor Box gegen Grid-Bereich; ca. 177 Fälle |
| `css/grid-aufgaben` | 10 Praxisaufgaben; „Löse die Aufgabe“ mit 9 gemessenen Aufgaben: eigenes CSS nur in LivePreview (bereinigt wie bei flexbox-aufgaben), Messung bei 900 und 320 px Vorschaubreite, implizite Spuren, Überlauf, `elementFromPoint`, Sticky nach Scrollen; ca. 210 Fälle |
| `css/subgrid` | Kanten-Messer: Subgrid gegen verschachteltes Grid, Flex mit `margin-top:auto` und `display: contents`; Kanten über alle Karten, Spurgrößen der Liste mit entscheidender Karte, Liniennamen, gap-Override; Chromium-Befunde (Span aus Namensliste, fieldset) im Text; ca. 120 Fälle |
| `css/fluide-layouts` | Fluid-Rechner: clamp() aus zwei Punkten, Vorschau bei bis zu 13 Breiten gemessen gegen Formel (rem+vw, px+vw, nur vw), Schriftgrößen-Simulation über `:root`, Seiten-Zoom als gekennzeichnetes Modell; ca. 30 Einstellungen, rund 1000 Werte |
| `css/viewport-einheiten` | 12 Viewport-Einheiten in der Vorschau gemessen (Breite, Höhe, Writing Mode, Scrollbar-Effekt, Overlay-Scrollbars erkannt); Adressleisten-Modell mit `interactive-widget` (als Modell gekennzeichnet) und echter Messbox der Lernseite; ca. 87 Fälle |
| `css/logical-properties` | Seiten-Messer: logische gegen physische Karte bei dir, direction, 5 Writing Modes und text-orientation, physische Longhands gemessen gegen eigene Zuordnungstabelle; Kaskade logisch/physisch; Chrome-Abweichung bei `upright` + rtl dokumentiert; ca. 107 Läufe |
| `css/responsive-komponenten` | Eine Komponente in drei Slots: Media Query, Container Query (inkl. `size`- und Selbst-Container-Falle) und intrinsisch; Variante, Slotbreite, cqi/cqb und Zeilen gemessen; 150 Fälle |
| `css/schrift` | Schrift-Messer: Font-Stacks (auch Testfamilie nur 300/600), Gewicht inkl. bolder/lighter-Tabelle, Stil, line-height in 5 Einheiten mit Vererbungsfalle, Zeilenboxen aus Range-Rects, Content Area gegen Canvas-Metriken, `font`-Shorthand; Schriften aus `public/demos/schrift/` (OFL); ca. 160 Fälle |
| `css/text-gestalten` | Text-Messer: Ausrichtung, Abstände, text-transform, text-wrap, Dekoration, Kürzen (Ellipsis, line-clamp, Flex-Falle); Kürzung, Zeilen und Ausrichtung gemessen, textContent gegen innerText; Chrome-Abweichung bei letter-spacing am Zeilenende dokumentiert; 143 Fälle je Breite |
| `css/webfonts` | Font-Loading-Labor (font-display, FontFace-Status mit Zeitstempeln, Resource Timing, Verschiebung nach dem Swap, Verzögerung als gekennzeichnete Simulation) und Achsen-Labor (wght, font-variation-settings gegen font-weight); Montserrat aus `public/demos/webfonts/` (OFL); ca. 116 Fälle |
| `css/farben` | Farblabor OKLCH gegen HSL: Serialisierung aus getComputedStyle, Pixel aus Canvas zurückgelesen, eigene Umrechnung und Gamut-Mapping nach CSS Color 4 §14.2; Chrome 156 clippt in der Canvas statt zu mappen; ca. 110 Fälle |
| `css/verlaeufe-schatten` | Verlaufslabor: Pixel über SVG-foreignObject → Canvas gegen eigene Rechnung (Linienlänge, Ecken, Fixup, Hints, Farbräume); Radius-Labor: genutzte Radien nach Skalierungsregel per elementFromPoint gemessen, Schatten als Ink Overflow; Chrome-Abweichung bei Color Hints; 134 Fälle |
| `css/object-fit-aspect-ratio` | object-fit-Labor mit selbst gezeichneten SVGs, berechnetes Bildrechteck als Overlay (per Screenshot geprüft); aspect-ratio-Labor in Block, Flex und Grid mit Begründung, wann das Verhältnis bricht; ca. 190 Fälle |
| `css/filter-clip-path` | Effekt-Labor (filter, backdrop-filter, clip-path, mask), Nebenwirkungs-Labor (Stacking Context, Containing Block, Hit-Testing) und Form-Interpolation; Chrome-Abweichungen dokumentiert (`url()` vor `brightness()`, Maske schneidet Klicks ab); 57 Fälle |
| `css/keyframes` | Keyframes-Labor: Zeitmodell per Web Animations API an festen Zeiten gemessen, Events (inkl. negativem Delay); Chrome-Abweichung bei doppeltem Selektor mit Timing Function pro Keyframe dokumentiert; 42 Einstellungen, 94 Messpunkte |
| `css/transforms` | Transform-Labor: Reihenfolge, transform-origin, Referenzbox, Einzeleigenschaften, 3D; Chrome rendert `transform-box` mit der content-box, getComputedStyle rechnet Prozente gegen die border-box; backface weicht von der m33-Regel ab |
| `css/scroll-driven-animations` | Timeline-Labor: scroll()/view(), benannte Timelines, `timeline-scope`, Ranges; headless in Chrome 153 gemessen (der versteckte Pane liefert keine Frames); 34 Fälle |
| `css/view-transitions` | Promises, Pseudo-Element-Baum und Geometrie gemessen; doppelter Name lässt `ready` mit InvalidStateError scheitern, Timeout nach ca. 4 s |
| `css/nesting` | Nesting-Labor: & als :is(), Spezifität, CSSNestedDeclarations, @-Regeln; `&__x` wird verworfen, Lightning CSS macht daraus `__title.card` |
| `css/at-property` | Drei kleine Labore: Wird die Regel registriert? (8 Varianten, CSSOM), typisierte gegen untypisierte Werte mit Vererbung, Interpolation per Web Animations API an festen Zeiten; Spezifikationen uneins bei Pflicht-Deskriptoren (Chrome 156 folgt dem WD 2024); 44 Fälle |
| `css/css-funktionen-farben` | Vier kleine Labore: color-mix(), relative Farben, light-dark(), round/mod/rem/abs/sign; getComputedStyle gegen eigene Rechnung; Chrome 156 kann color-mix() nur mit zwei Farben; 102 Fälle |
| `css/anchor-positioning` | Drei kleine Labore: position-area gegen Rechnung, Anker-Suche (inkl. Popover), Fallbacks bei zwei Containerbreiten; Chrome-Abweichungen bei doppeltem Ankernamen und `position-visibility`; ca. 60 Fälle |
| `css/scope` | Drei kleine Labore: Grenzen des Scopes (Donut), Nähe in der Kaskade gegen eigene Rechnung, @scope ohne Selektor im inline-`<style>`; 33 Einstellungen plus ca. 27 Einzelprüfungen |
| `css/design-tokens-theming` | Drei kleine Labore: Token-Ebenen mit Kontrast in beiden Themes, „Wer bestimmt das Theme?“ (4 Wege × System/Hell/Dunkel), Alias-Auflösung; beschreibt den Theme-Schutz dieser Seite; 45 Fälle |
| `css/sass-oder-css` | Zwei kleine Labore: feste Sass-Ausgabe gegen natives CSS (Farben, Regeln im CSSOM), CSS `@function` und `if()` je Element gemessen; Sass-Fakten auf sass-lang.com und im Dart-Sass-Changelog geprüft; 30 Fälle |
| `css/containment` | Zwei Labore: Nebenwirkungen von 11 Regeln (alle `contain`-Werte, `content-visibility: auto`, `will-change`) mit/ohne `contain-intrinsic-size` (Höhe, Containing Block, Stacking Context, Paint-Clipping per elementFromPoint); Liste mit `content-visibility` (checkVisibility, Statuswechsel-Events); headless in Chromium 153; ca. 46 Fälle |
| `css/critical-css-devtools` | Zwei Labore: Was liegt im ersten Viewport (375×667, 1280×720) und welche Regeln braucht es (Kandidat für Critical CSS, als Modell gekennzeichnet); Mini-Coverage per querySelectorAll mit Interaktions-Pseudoklassen und @media; Tooling auf angular.dev (Beasties), Next.js-Doku (`inlineCss` experimentell) und DevTools-Docs geprüft; 10 Fälle |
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

Geplante Runden (je sechs Lektionen; seit 23.12.2026 sind HTML und CSS komplett):

7. ✓ erledigt: `flexbox-grundlagen`, `flex-groessen`, `flex-min-width`, `grid-grundlagen`, `grid-fr-minmax`, `auto-fit-auto-fill`
8. ✓ erledigt: `flexbox-oder-grid`, `responsive-grundlagen`, `custom-properties`, `supports-fallbacks`, `transitions`, `performante-animationen`
9. ✓ erledigt: HTML `seitenstruktur`, `textauszeichnung`, `links-buttons`, `dialog`, `responsive-bilder`, `iframes`
10. ✓ erledigt: Laden und Rendern: `html/lade-events`, `html/script-laden`, `html/ressourcen-laden`, `html/resource-hints`, `css/render-tree`, `css/rendering-pipeline`
11. ✓ erledigt: Architektur und mehr: `css/layout-thrashing`, `css/stylesheets-strukturieren`, `css/utility-first`, `css/scoping-ansaetze`, `css/css-antipatterns`, `html/native-statt-js`
12. ✓ erledigt: Interviewwissen und Frameworks: `html/html-in-frameworks`, `html/html-interviewfragen`, `css/css-interviewfragen`, `css/css-vorhersagen`, `css/css-debugging`, `css/css-architektur-begruenden`
13. ✓ erledigt: Abschlusstests und Flexbox/Grid: `html/html-abschlusstest`, `css/css-abschlusstest`, `css/flex-wrap`, `css/flexbox-aufgaben`, `css/grid-linien-bereiche`, `css/grid-auto-flow-ausrichtung`
14. ✓ erledigt: Grid und Responsive: `css/grid-aufgaben`, `css/subgrid`, `css/fluide-layouts`, `css/viewport-einheiten`, `css/logical-properties`, `css/responsive-komponenten`
15. ✓ erledigt: Gestaltung: `css/schrift`, `css/text-gestalten`, `css/webfonts`, `css/farben`, `css/verlaeufe-schatten`, `css/object-fit-aspect-ratio`
16. ✓ erledigt: Effekte und Animation: `css/filter-clip-path`, `css/keyframes`, `css/transforms`, `css/scroll-driven-animations`, `css/view-transitions`, `css/nesting`
17. ✓ erledigt: Modernes CSS und Architektur: `css/css-funktionen-farben`, `css/anchor-positioning`, `css/scope`, `css/at-property`, `css/sass-oder-css`, `css/design-tokens-theming`
18. Rendering und HTML-Inhalte: ✓ `css/containment`, ✓ `css/critical-css-devtools` (vorgezogen), ✓ `html/ueberschriften`, `html/listen`, `html/bilder`, `html/picture-formate`
19. ✓ erledigt: HTML Medien und native Elemente: `html/audio-video`, `html/svg`, `html/details-summary`, `html/popover`, `html/progress-meter`, `html/template-slot`
20. ✓ erledigt: HTML Rest (5): `html/contenteditable`, `html/title-meta-viewport`, `html/canonical-open-graph`, `html/strukturierte-daten`, `html/valides-html`
Runden 18–20 (HTML, 23.12.2026): 15 Lektionen mit 1.770–2.190 Wörtern, je 10–12 Karteikarten, 1–2 Demos und 2 Grafiken, ohne `<Stufe>` wie die übrigen HTML-Lektionen. Browserverhalten in Chromium 153 geprüft, Karten und Quizantworten je Runde von einem zweiten Agenten gegen die Lektion gelesen. `html/html-abschlusstest` hat 15 Fragen dazubekommen (jetzt 55, eine je neuer Lektion) und zeigt jetzt eine Frage pro Seite. Nach dem Prüfen lässt sich zwischen Aufgabe, Erklärung und Messung umschalten. Die Tests zu CSS und Performance laufen seit 23.12.2026 genauso, die Bedienung liegt für alle drei in `components/react/FinalTest.tsx`. Der CSS-Abschlusstest hat am 23.12.2026 31 Fragen dazubekommen (jetzt 75) und deckt damit alle CSS-Lektionen ab.

- **W3C-Validator offline (Stand 23.12.2026):** `validator.w3.org` ist nach einem Einbruch über den Nu Html Checker abgeschaltet. `html/valides-html` hat dazu einen datierten Hinweis: entfernen, sobald der Dienst zurück ist. `html/content-modelle` und `html/html-best-practices` verweisen ebenfalls auf den Dienst.
- `accessibility/slider-datum`: `progress` und `meter` zeigten wegen des Basis-Stylesheets graue Balken ohne Animation, behoben mit `all: revert`.

### Sprachliche Überarbeitung älterer Lektionen (23. Dezember 2026)

Viele ältere Lektionen klangen wie eine Spezifikation (viele „laut …“-Verweise, große Tabellen, Definitionen zuerst). Vorbild ist `css/render-tree`. Überarbeitet wurden die 43 auffälligsten Lektionen: 17 HTML, 19 CSS (mit `render-tree`) und 7 Performance.

- **Muster:** Einstieg mit einem Problem samt Code, dann „Nach dieser Lektion kannst du“, Begriffe vor der ersten Verwendung erklären, Normen und Quellen nur in `sources`, Randwissen in `<Deeper>`, Codezeilen möglichst höchstens 40 Zeichen.
- **Unverändert:** Titel, Quellen, Demos, Grafiken, Interviewfragen und Quizfragen (Ausnahme: sachlich falsche Stellen).
- **Prüfung:** Jede Lektion hat ein zweiter Agent gegen die alte Fassung gelesen und Beispiele in Chromium 153 nachgemessen. Dabei wurden auch Fehler der alten Fassungen behoben, z.B. Popover-Position (`anchor-positioning`), stehender Farbverlauf (`at-property`), React-Dialog im Strict Mode (`dialog`), `contain: content size` (`containment`), Video als LCP-Element (`bildformate`).
- **Erledigt:** Das Kürzen der zu hohen Demos, siehe nächster Abschnitt.

### Kleine Demos für CSS, HTML und Performance (23. Dezember 2026)

Auftrag des Nutzers: Jede Demo passt auf einen Handy-Bildschirm. Umgesetzt für 135 Lektionen (76 CSS, 30 HTML, 29 Performance).

- **Rahmen:** `MiniPlayground` (`src/components/playground/MiniPlayground.tsx`): Titel, Aufgabe in einem Satz, höchstens drei Regler, Vorschau, kurzes Ergebnis, Rest zugeklappt. Eine Kernaussage pro Demo. Große alte Demos wurden in zwei bis fünf kleine geteilt und stehen an der passenden Textstelle. Der Abschnitt „Ausprobieren“ ist dort weg.
- **Grenze:** höchstens 640 px bei 375 px Breite, in jedem Zustand (zugeklappt). Passende Performance-Demos blieben im alten Rahmen `Playground`. Dieser ist am Handy (bis 480 px) enger gesetzt und zeigt nur das Zurücksetzen-Symbol, auch in den anderen Themen.
- **Weggefallen:** seltene Einstellungen, große Messtabellen, der Vergleich „Rechnung gegen Messung“ und einige freie Editoren. Die Tabelle „Lektionen“ weiter oben beschreibt für diese drei Themen noch die alten, großen Demos.
- **Korrigiert:** falsche Stellen in alten Demos und Texten, z.B. `returnValue` nach Esc (Firefox und Chrome verschieden), Versionsnummern-Vergleich beim Stacking Context, Container-Demo mit falscher Breite, Start des Hintergrundbilds im Lademodell.
- **Prüfung:** Skript spielt alle Reglerstellungen bei 375 px durch (Höhe, Überlauf, Konsole, axe hell und dunkel). Es tippt nicht in Textfelder. Safari wurde nicht geprüft. Demos mit echten Dateilisten der Seite sind im fertigen Build höher als im Testaufbau, sie wurden dort und live nachgemessen.

### Kleine Demos für Accessibility (23. Dezember 2026)

Auftrag des Nutzers: auch die zu hohen Demos in Accessibility kürzen. Von 38 Lektionen hatten 33 eine Demo über 640 px (bei 375 px Breite).

- **Schlecht/Gut:** neuer Rahmen `MiniGoodBad` (`src/components/playground/MiniGoodBad.tsx`) mit Umschalter, Ansage-Feld und Tasten zum Antippen. Knapp zu hohe Demos blieben im alten Rahmen und wurden nur gekürzt.
- **Tasten am Handy:** Verlangt eine Demo Tab, Enter, Esc oder Pfeile, gibt es dafür Knöpfe: `KeyButtons` (Tab, Enter) oder `DemoKeys` (`src/components/playground/DemoKeys.tsx`, auch Leertaste, Esc, Pfeile, Pos1, Ende, Buchstaben). Sie ahmen Tasten nach, eine Messung mit echter Tastatur ersetzen sie nicht.
- **Checkliste in `testen`:** ein Bereich pro Ansicht. Speicherschlüssel und Format sind gleich geblieben.
- **Korrigiert:** Karussell-Code in `bewegung` (ein Mausklick auf „Stoppen“ startete sofort wieder, jetzt `:focus-visible`), Text zur Farbsimulation passte nur zu Deuteranopie, Checkliste verlor im StrictMode den Stand, Zähler im Warenkorb von `aria`.
- **Nicht geprüft:** Safari und echte Screenreader.

### Demos in JavaScript, TypeScript und Angular gekürzt (28. Dezember 2026)

Auftrag des Nutzers: auch hier passt jede Demo auf einen Handy-Bildschirm. Vorher waren 99 von 472 Demos in 68 Lektionen höher als 640 px (bei 375 px Breite).

- **Rahmen enger:** `Playground` hat am Handy (bis 480 px) weniger Abstand (`src/styles/playground.css`), ebenso `CodeStepper` (`src/styles/code-stepper.css`). Das gilt für alle Themen. Am Desktop bleibt alles gleich.
- **Texte kürzer:** kürzere Hinweiszeilen, Aufgaben und Ergebnisse, weniger Protokollzeilen. Umgebaut wurde keine Demo.
- **Korrigiert:** Clean-Code-Demo „Wie tief liegt der Ausgang?“ machte die Seite breiter als den Bildschirm, die Legende im track-Labor (Control Flow) lief über den Rand.
- **Build:** Gleichnamige Beispieldateien mit anderer Endung (`cart.ts`, `cart.d.ts`) aus zwei Lektionen konnten den Build je nach Reihenfolge abbrechen. `createIsolatedTwoslasher` in `src/lib/twoslash-config.ts` trennt sie.
- **Nicht geprüft:** Safari und echte Handys.

### Arbeitsweise mit Subagents

Seit Runde 16 sparsam (Wunsch des Nutzers wegen Tokenverbrauchs): ein frischer Agent pro Lektion, höchstens zwei gleichzeitig (seit 11.12.2026 auf Wunsch des Nutzers fünf), höchstens ca. 50 Testfälle pro Playground; Karteikarten (`notes`) schreibt danach ein günstigeres Modell. Brief: Scratchpad `brief-runde17.md`.

Mehrere Lektionen parallel schreiben lassen funktioniert gut, wenn jeder Agent nur seine eigenen Dateien anfasst (MDX, Demo, eigene CSS-Datei unter `src/styles/demos/`). Vorgabe: `docs/LEKTIONEN-SCHREIBEN.md` und die Referenzlektion `css/box-model` lesen, alle Fakten per WebFetch prüfen, kein `npm run build` während der Dev-Server läuft. Danach selbst prüfen: Build, axe, Handy, Stichproben der Fakten.

## Thema Accessibility (Ausbau ab 11. Dezember 2026)

Auftrag des Nutzers: Kurs auf Vollständigkeit und Tiefe prüfen und nach 13 Themenbereichen erweitern (Liste im Scratchpad `a11y-themenliste.md`), frameworkunabhängig, Schlecht/Gut im Vergleich, Demos selbst barrierefrei. Bestandsaufnahme: fachlich solide; korrigiert wurden EN 301 549 (V3.2.1 nur unter der Web-Richtlinie gelistet, für BFSG noch keine Vermutungswirkung; V4.1.1 vom 2.9.2026 erst nach Listung), WCAG ≠ Rechtskonformität (BFSGV, BITV § 4), Zielgröße-Ausnahmen, Dialog-Tab-Verhalten, ariaNotify experimentell, axe und WCAG 2.2. Neue Gruppen: grundlagen, semantik, tastatur, wahrnehmung, formulare, dynamik, komponenten, mobil, kognitiv, testen, recht, praxis. Alte Gruppen-IDs (kern, interaktion) entfallen, Slugs bleiben (Fortschritt bleibt erhalten). Brief: Scratchpad `brief-a11y.md`.

Fertig (neu, alle 26 mit Demos, Interviewfragen, Übungen, Quiz und Karteikarten): wcag-verstehen, screenreader-accessibility-tree, verstecken, roving-tabindex, zoom-reflow, audio-video, formulare-vertiefung, navigation-seitentitel, lange-listen, native-oder-eigen, dialoge-popover, tabs-carousel, menues, combobox-listbox, tabellen-grids, slider-datum, tree-drag-drop, touch-gesten, mobile-screenreader, kognitive-barrierefreiheit, debugging-audits, standards-prozess, a11y-antipatterns, praxis-audit, a11y-interviewfragen, a11y-abschlusstest. Damit ist der Kurs komplett (38/38).

Korrekturen an bestehenden Lektionen im Zuge des Ausbaus: `live-regionen` (Gatsby-Studie: nach dem Nachtest im Oktober 2019 lautet die Empfehlung fokussierter Skip-Link plus Ansage, nicht Fokus auf die Überschrift), `bewegung` (Karussell wie in der APG: Hover pausiert, Tastaturfokus stoppt dauerhaft), `src/lib/a11y.ts` (`select` mit `multiple` oder `size > 1` ist eine Listbox, sonst Combobox).

Bewusst anders als geplant: Im `praxis-audit` läuft axe nicht live in der Demo, sondern zeigt ein vorher gemessenes Ergebnis (axe-core 4.14.1, 11.12.2026). Grund: Turbopack schreibt den axe-Quelltext so um, dass er im iframe nicht startet; eine Regel in `next.config` nur für eine Demo war es nicht wert. Der Abschlusstest (40 Fragen) deckt die 35 Lektionen ab, die beim Schreiben fertig waren; praxis-audit und a11y-interviewfragen sind nur verlinkt.

## Thema Angular (ab 11. Dezember 2026, aktiv seit 12. Dezember 2026)

Kursplan mit 80 Lektionen nach den 24 Themenbereichen des Nutzers, Stand Angular 22.3 (Fakten im Scratchpad `angular-facts.md`, Brief `brief-angular.md`). RxJS 7.8.2 ist installiert, damit Marble-Diagramme echtes RxJS nutzen. Moderne APIs zuerst, klassische gekennzeichnet, API-Status (stabil/experimentell/deprecated/entfernt) je Lektion.

Fertig (20 von 80, mit Demos, Interviewfragen, Übungen und Quiz, noch ohne Karteikarten): angular-ueberblick, bootstrap-standalone, ngmodules, compiler-build, komponenten-aufbau, template-bindings, host-bindings, content-projection, dynamische-komponenten, control-flow, directives, inputs-outputs, queries, kommunikation-strategien, lifecycle-hooks, render-hooks-cleanup, di-grundlagen, provider-arten, injector-hierarchie, signals-grundlagen. Seit 17.12.2026 dazu (14, alle nach docs/DIDAKTIK.md mit Lernstufen und durchgehendem Beispiel): effects-linked-signal, resource, signals-und-rxjs, rxjs-grundlagen, subjects, rxjs-operatoren, higher-order-mapping, rxjs-kombinieren, rxjs-fehler-cleanup, change-detection, zone-zoneless, cdref-fehler, router-grundlagen, route-daten. dynamische-komponenten wurde als Didaktik-Pilot neu geschrieben (16.12.2026). Die übrigen älteren Lektionen bleiben im alten Aufbau (Nutzer 17.12.2026: nichts umbauen). Das Thema ist seit 12.12.2026 aktiv; noch nicht geschriebene Lektionen erscheinen im Kursplan als „geplant“. Halbfertige Lektionen werden beim Deploy nicht mitgenommen (nicht committen, solange der Agent arbeitet).

Korrekturen aus den Agenten-Berichten: View Engine für Apps in v12 entfernt (nicht v13); `provideHttpClient()` in Component-`providers` ist zuerst ein TypeScript-Fehler, NG0207 nur zur Laufzeit; `ngOnChanges` meldet auch Signal-Inputs. Gruppe „Komponentenkommunikation“ heißt „Kommunikation zwischen Komponenten“ (lange Großbuchstaben-Eyebrow lief am Handy über; `.eyebrow` darf jetzt umbrechen).

Karteikarten Angular (19.12.2026): alle 34 fertigen Lektionen haben `notes` (8–12 Karten, zusammen 408), geschrieben aus der jeweiligen Lektion (Auftrag scratchpad/brief-angular-notes.md). Ohne Angular-Compiler: Code nur aus der Lektion, ohne twoslash. Zweiter Durchgang mit frischen Prüfern gegen den Lektionstext (scratchpad/brief-angular-notes-review.md): rund 70 Karten korrigiert, meist Bezeichner im Text oder Template, die im Kartencode fehlten, zu allgemeine Regeln („immer“, „nur“ ohne die Grenze der Lektion) und ein falsch gezeichnetes debounceTime-Marble. Die „noch ohne Karteikarten“-Angaben oben gelten damit nicht mehr. Neue Angular-Lektionen brauchen ihre Karteikarten jeweils mit.

Angular Runde 1 der fehlenden Lektionen (22.12.2026, Wunsch des Nutzers): guards-resolver (2.655 Wörter), navigation-ablauf (2.328), template-driven-forms (2.309), reactive-forms (2.707), forms-validierung (2.551), control-value-accessor (2.496). Neuer Auftrag scratchpad/brief-angular-r1.md: DIDAKTIK.md (vier Stufen, ein durchgehendes Beispiel) plus Längenregel (≤ ~3.000 Wörter, 3 Übungen, 4–5 Interviewfragen, 5–6 Quizfragen), je zwei kleine Modell-Demos, Karteikarten (11–12) gleich mit. Zwei Prüfer haben 14 Karten korrigiert. Versionsangaben gegen den Angular-CHANGELOG geprüft (push mit Array v20.2, currentSnapshot v21.2/v22.0 Pflicht, Route Resources öffentlich v22.2, Error Boundaries v22.3). Geprüft: Schema, tsc, Build, Sprungmarken, axe und Überlauf bei 375 hell/1280 dunkel auf den 6 Lektionen und ihren Karteikarten, alle Demo-Zustände ≤ 628 px bei 375 px. Korrigiert: leere erste Tabellen-Kopfzellen (3), eine E-Mail-Adresse in SVG-Text und -title wurde von MDX zum Link (nested-interactive und Hydration-Fehler; Text jetzt als ein JS-String), zwei veraltete Sprungmarken in subjects. Merke: Text in SVG-Elementen in MDX als {"…"} schreiben, sonst greifen Markdown-Autolinks.

Angular Runde 2 (22.12.2026): signal-forms (2.745 Wörter), httpclient (2.614), interceptors (2.334), api-schicht (2.419), state-grundlagen (2.469), ngrx-store (2.938), je 12 Karteikarten. Auftrag scratchpad/brief-angular-r2.md (wie Runde 1 plus die axe-Lehren). Zwei Prüfer haben 10 Karten korrigiert. Versionsangaben gegen CHANGELOG und Quelltext geprüft (timeout v20.1, HttpClient ohne Provider v21, fetch Standard und withFetch/reportProgress deprecated v22.0, JSONP deprecated v22.1, statusText deprecated v21, withRequestsMadeViaParent stabil v19, @Service v22, XHR auf dem Server soll in v23 entfallen, NG_STATUS_CLASSES in forms/signals/compat; NgRx: 10 Neuabos bei Effect-Fehlern, DevTools maxAge false und logOnly false als Standard, concatLatestFrom in @ngrx/operators). Geprüft: Schema, tsc, Build, Sprungmarken, axe/Überlauf 375 hell/1280 dunkel auf 6 Lektionen und ihren Karteikarten ohne Befund, alle Demo-Zustände ≤ 633 px. NgRx-Demo war 660 px: Protokollzeilen gekürzt, jetzt höchstens 628 px (im Dev-Server gemessen), im Build 606 px.

Startseite neu aufgebaut (22.12.2026, nach Entwurf): Kopfzeile mit Start, Alle Themen, Daily Quiz, Karteikarten und breiterem Suchfeld (füllt ab 1024 px den freien Platz, max. 460 px; darunter nur Symbol). Oben eine Schnellzugriff-Leiste (Weiterlernen mit zuletzt geöffneter Lektion, Daily Quiz mit echter Fragenzahl aus gelesenen Lektionen, Karteikarten mit Anzahl aus den Daten). Hero „Dein Wissen. Dein Tempo.“ mit Glaskarten und zwei Kugeln, ohne Swoosh. Zwei große Karten Daily Quiz (rosa) und Karteikarten (lavendel), Bilder rein dekorativ und unter 480 px ausgeblendet. Themenbibliothek mit Filterfeld (Statusmeldung für Screenreader). Die Zahlen aus dem Entwurf („5 Fragen“, „ca. 3 Min.“) wurden nicht übernommen, weil der Daily Quiz bis zu 50 Fragen hat und keine Zeit gemessen wird; das Paletten-Symbol fehlt, weil es keine Farbauswahl gibt. „Täglicher Wissenstest“ heißt jetzt überall „Daily Quiz“. ResumeCard, DailyQuizCard und das data-resume-Skript entfernt. Geprüft: tsc, Build, axe/Überlauf auf /, /karteikarten/, /wissenstest/, /themen/ und einer Lektion ohne Befund; Kopfzeile bei 768, 1024 und 1280 px einzeilig.

Angular Runde 3 (22.12.2026): signal-store (2.251 Wörter, 11 Karten), state-strategie (2.205, 11), angular-performance (2.315, 11), defer-views (2.020, 12), bundle-listen (2.660, 12), profiling (2.424, 12). Auftrag scratchpad/brief-angular-r3.md (wie Runde 2, plus Logzeilen ≤ 40 Zeichen). Zwei Prüfer haben 9 Karten korrigiert. Korrektur von mir: bundle-listen nannte `stats.json`; laut angular-cli-Quelltext schreibt `--stats-json` seit CLI 22.2 `browser-stats.json` (bis 22.1 `stats.json`), jetzt richtig; performance/bundle-groesse war schon korrekt. Geprüft: Schema, tsc, mdx, Build, Sprungmarken (nur die 2 bekannten Fehlalarme), axe/Überlauf 375 hell/1280 dunkel auf 6 Lektionen und ihren Karteikarten ohne Befund. Demo-Höhen auf dem Handy: drei Demos waren zu hoch oder zu breit (Bundles 664 px und +7 px durch den langen Titel „NgOptimizedImage“, Profiling 673 px wegen zweizeiliger Auswahl, Pipe-Demo 640 px). Beschriftungen und Titel gekürzt, Legende der Profiling-Auswahl nur für Screenreader. Jetzt alle ≤ 617 px.

Angular Runde 4 (22.12.2026): ssr-grundlagen (1.891 Wörter, 12 Karten), hydration (2.543, 12), ssr-praxis (2.272, 11), cdk-overlay (2.221, 12), cdk-a11y (2.540, 12), cdk-scroll-dnd (2.152, 12). Auftrag scratchpad/brief-angular-r4.md (plus Grenzen für Demo-Titel und Auswahl-Beschriftungen, Versionsangaben gegen den Quelltext von 22.3.x). Drei Prüfer haben 15 Karten korrigiert und eine ergänzt (ssr-praxis: keine persönlichen Daten in den Transfer Cache). Selbst nachgeprüft: withIncrementalHydration ist laut 22.3.x-Quelltext seit v22.0 deprecated (Incremental Hydration ist Standard, Entfernen geplant für v24), withNoIncrementalHydration neu in v22.0. Geprüft: Schema, tsc, mdx, Build, Sprungmarken (nur die 2 bekannten Fehlalarme), axe/Überlauf 375 hell/1280 dunkel auf 6 Lektionen und ihren Karteikarten ohne Befund, alle Demo-Zustände ≤ 619 px (auch alle Optionen der Auswahlliste in ssr-praxis).

Angular Runde 5 (22.12.2026): ui-bibliothek (2.228 Wörter, 12 Karten), angular-security (2.082, 12), auth (2.926, 12), testing-grundlagen (2.248, 11), komponenten-tests (2.376, 11), async-tests (2.271, 12). Auftrag scratchpad/brief-angular-r5.md. Sicherheits- und Auth-Demos zeigen Angriffe nur als feste, harmlose Texte; kein echter Speicher, keine Cookies, kein Netzwerk. Selbst nachgeprüft: RFC 10017 „OAuth 2.0 for Browser-Based Applications“ ist veröffentlicht (rfc-editor.org), Quellenlink vom Entwurf auf die RFC umgestellt. Prüfer haben 10 Karten korrigiert (vor allem undefinierte Bezeichner im Kartencode). Geprüft: Schema, tsc, mdx, Build, Sprungmarken (nur die 2 bekannten Fehlalarme), axe/Überlauf 375 hell/1280 dunkel auf 6 Lektionen und ihren Karteikarten ohne Befund, alle Kombinationen der Demo-Bedienelemente ≤ 630 px (höchste: Sicherheitsdemo „Was bleibt von der Bio?“).

Angular Runde 6 (22.12.2026): http-router-tests (2.565 Wörter, 12 Karten), e2e-tests (2.602, 12), architektur-grundlagen (2.244, 12), design-patterns (2.358, 11), libraries-monorepo (2.397, 12), error-handling (2.451, 12). Auftrag scratchpad/brief-angular-r6.md. Selbst nachgeprüft: `@boundary`/`onViewError` neu in v22.2 und Developer Preview (CHANGELOG 22.2.0, error-boundaries.md auf 22.3.x); `@angular/build:ng-packagr` deprecated in CLI 22.3 zugunsten von `@angular/build:library`, `entry-point`-Schematic neu in 22.3 (CLI-CHANGELOG, builders.json); Protractor: CLI legt es seit v12 nicht mehr an, End of Life August 2023 (angular/protractor#5502, ersetzt den nicht erreichbaren Blog-Link). Prüfer haben rund 35 Karten ergänzt, fast alle mit Erklärungen für sonst unerklärte Namen im Kartencode. Zwei Demos waren zu hoch (E2E „Warten oder raten?“ 677 px, Design Patterns 647 px): Texte gekürzt, Protokollzeilen zusammengelegt, doppelte Beschriftung der Auswahl nur sichtbar ausgeblendet; jetzt 611 bzw. 609 px. Geprüft: Schema, tsc, mdx, Build, Sprungmarken (nur die 2 bekannten Fehlalarme), axe/Überlauf 375 hell/1280 dunkel auf 6 Lektionen und ihren Karteikarten ohne Befund, alle Kombinationen der Demo-Bedienelemente ≤ 622 px.

Angular Runde 7 (22.12.2026): debugging (2.428 Wörter, 12 Karten), i18n (2.335, 12), build-konfiguration (2.637, 12), deployment (2.408, 12), migrationen (2.225, 12), angular-best-practices (2.276, 12). Auftrag scratchpad/brief-angular-r7.md (neu: jeder Name im Kartencode erklärt, feste Textgrenzen für Demos). Deployment-Demos bilden Service Worker und Cache nur im Speicher nach. Selbst nachgeprüft: OnPush Standard seit v22 (`Eager` statt `Default`), `withFetch` deprecated in v22, `ComponentFactoryResolver` und `provideRoutes` in v22 entfernt (alles CHANGELOG 22.0.0); Control-Flow-Migration läuft beim Update auf v21 automatisch (migrations.json 21.0.x); Fehler-Links auf `v22.angular.dev` (error_details_base_url.ts); SSR-Server übergibt jede Anfrage an `angularApp.handle()` (server.ts-Vorlage 22.3.x). Prüfer haben rund 35 Karten ergänzt oder korrigiert. Nebenbei behoben: Das Inhaltsverzeichnis (`src/lib/content.ts`, plainText) hat jeden Unterstrich entfernt, dadurch zeigte der Link zu „LOCALE_ID und die Pipes“ ins Leere; jetzt werden nur Hervorhebungs-Unterstriche entfernt. Neues Prüfskript scratchpad/toc-check.mjs: 347 Seiten, 0 Fehler. Geprüft: Schema, tsc, mdx, Build, Sprungmarken (nur die 2 bekannten Fehlalarme), axe/Überlauf 375 hell/1280 dunkel auf 6 Lektionen und ihren Karteikarten ohne Befund, alle Kombinationen der Demo-Bedienelemente ≤ 608 px. Bekannt und unverändert: Platzhalter-Links ohne Ziel in Accessibility-Demos (z. B. lange-listen) und css/vererbung → /x.

Angular Runde 8 (22.12.2026), damit sind alle 80 Angular-Lektionen geschrieben: angular-interviewfragen (2.424 Wörter, 12 Karten; Trainer mit 48 Fragen, Filter nach Bereich und Stufe), angular-vorhersagen (2.000, 12; 16 Code-Aufgaben mit Quellenkommentar je Aufgabe), angular-szenarien (1.973, 12; 8 Szenarien mit je 3 Optionen und Standard der Lektionen), angular-abschlusstest (1.443, 12; `AngularFinalTest` mit 52 neuen Fragen in 13 Bereichen, Auswertung je Bereich, nichts gespeichert). Alle 16 Vorhersagen und 52 Testfragen unabhängig gegen Lektionen und den 22.3.x-Quelltext geprüft, keine falsche Antwort gefunden. Prüfungen: mdx, Schema (80), tsc, Build, Sprungmarken (nur bekannte Fehlalarme), Inhaltsverzeichnis (351 Seiten, 0 Probleme), axe und Überlauf (375 hell, 1280 dunkel), Demo-Höhen bei 375 px: 576, 599, 603, Test 619, Auswertung 638.

## Thema TypeScript (ab 17. Dezember 2026)

Auftrag: 16 Kategorien, 48 Lektionen, frameworkunabhängig, für Entwickler mit JS-Erfahrung und Interviewvorbereitung. Kursplan `src/data/curriculum/typescript.ts`, Regeln und Pflichtinhalte je Lektion in `docs/TYPESCRIPT.md` (zusätzlich zu `docs/DIDAKTIK.md`). Thema bleibt „geplant“, bis die erste Kategorie fertig ist.

Infrastruktur (17.12.2026):
- **Twoslash beim Build:** ```ts twoslash`-Blöcke und Frontmatter-Code mit `twoslash: true` werden mit dem echten Compiler (TypeScript 6.0, JS-API; 7.0 hat keine, 7.1 eine neue, andere) geprüft; `// ^?` zeigt abgeleitete Typen, `// @errors` erwartete Fehler mit echtem Meldungstext. Unerwartete Fehler brechen den Build ab. Anzeige als eigene Zeilen statt Hover (Tastatur, Screenreader, Handy). Dateien: `src/lib/twoslash-config.ts`, `src/mdx/rehype-shiki.mjs`, `src/lib/highlight.ts`; `serverExternalPackages` in next.config.
- **Prüfskript:** `node scripts/check-twoslash.mjs typescript/<slug>` prüft alle ts-Blöcke inkl. Quiz-Code (Quiz ohne Anzeige, damit nichts verraten wird).
- **Live-Prüfung im Browser:** `TsPlayground` (Compiler im Web Worker, erst auf Klick geladen, Code wird nie ausgeführt), siehe `docs/TS-PLAYGROUND.md`.
- **Schema:** Übungen mit `difficulty` (Grundlagen/Fortgeschritten/Herausforderung), Interviewfragen mit `followups` (mögliche Rückfragen), Quiz-Arten Typinferenz/Compilerfehler/Codeverständnis, `<Callout type="interview">` als dezente Markierung.

Veröffentlicht (5 von 48, Thema aktiv seit 17.12.2026): einfuehrung, compiler-inferenz, primitive-literal-types, besondere-typen, arrays-tuples. Geprüft auf dem Build: 188 Codeblöcke mit dem Compiler ohne Fehler, axe 0 und kein Überlauf bei 375 hell und 1280 dunkel, Live-Prüfer aktiviert 620 px hoch bei 375. Gemeinsame Beispiel-Domäne (englische Bezeichner und Werte) in docs/TYPESCRIPT.md. Nutzer 17.12.2026: nach den ersten fünf Lektionen Pause. Am 17.12.2026 auf Wunsch des Nutzers mit aktivem Thema veröffentlicht; weiter ab objekte-typisieren.

Veröffentlicht am 17.12.2026 (Lektionen 06–20): objekte-typisieren, interfaces, type-vs-interface, structural-typing, union-types, intersection-types, discriminated-unions, narrowing-grundlagen, type-guards, assertion-nullability, funktionen-typisieren, funktionen-fortgeschritten, async-funktionen, generics-einfuehrung, generische-typen. Geprüft auf dem Build: alle 20 TS-Lektionen zusammen 788 Codeblöcke mit dem Compiler ohne Fehler, tsc ok, axe 0, kein Überlauf und Demo-Höhen ok bei 375 hell und 1280 dunkel. Lektionen 21–25 (18.12.2026, noch nicht veröffentlicht): generic-constraints, generics-praxis, keyof-typeof, indexed-access, utility-objekte, direkt im Erklärstil geschrieben (Auftrag scratchpad/brief-ts-neu.md). Geprüft auf dem Build: 1542 Codeblöcke im Kurs ohne Fehler, tsc ok, 573 Sprungmarken ok, axe 0 und kein Überlauf bei 375 hell und 1280 dunkel; Demo-Höhen in allen Zuständen gemessen, nach Kürzung von sechs Demos (642–709 px) höchstens 619 px. Lektionen 26–30 (18.12.2026, noch nicht veröffentlicht): utility-unions, utility-funktionen, type-assertions, as-const-satisfies, runtime-safety (mit Zod 4, in Twoslash geprüft; TsPlayground kann zod nicht importieren). Geprüft auf dem Build: 1807 Codeblöcke im Kurs ohne Fehler, tsc ok, 695 Sprungmarken ok, axe 0 und kein Überlauf bei 375 hell und 1280 dunkel; Demo-Höhen in allen Kombinationen gemessen, höchstens 607 px (strengeres Höhenziel im Auftrag hat gewirkt). Mit runtime-safety werden die vielen „geplant“-Verweise auf diese Lektion automatisch zu Links. Lektionen 31–35 (18.12.2026, noch nicht veröffentlicht): mapped-types, conditional-types, template-literal-recursive, varianz, klassen. conditional-types zeigt die strengere Distributionsprüfung aus 7.1 an einem nachgestellten Beispiel (6.0 und 7.0 still, 7.1 TS2344). Geprüft auf dem Build: 2107 Codeblöcke im Kurs ohne Fehler, tsc ok, 822 Sprungmarken ok, axe 0 und kein Überlauf bei 375 hell und 1280 dunkel; Demo-Höhen in allen Kombinationen höchstens 594 px. Lektionen 36–40 (18.12.2026, noch nicht veröffentlicht): vererbung-abstraktion, decorators, module-imports, declaration-files, tsconfig. Decorators: TC39 hat sie im Mai 2026 auf Stage 2.7 zurückgestuft (im Repository tc39/proposal-decorators nachgeprüft); keine Engine führt sie aus. nodenext-Beispiele und untypisierte JS-Pakete kann Twoslash nicht nachbilden, dort steht echte Ausgabe von tsc 7.1 in nocheck-Blöcken. Prüfskript verschärft: check-twoslash meldet jetzt auch angekündigte, aber ausgebliebene Fehler (Gegenprobe mit einem Testblock; alle 2295 Blöcke des Kurses bestehen). ScrollTable: gleiche Spaltenköpfe ergaben doppelte Regionsnamen (axe landmark-unique auf tsconfig), jetzt durchnummeriert. Geprüft auf dem Build: tsc ok, 944 Sprungmarken ok, axe 0 und kein Überlauf bei 375 hell und 1280 dunkel; Demo-Höhen in allen Kombinationen höchstens 631 px. Lektionen 41–45 (19.12.2026, noch nicht veröffentlicht): strict-optionen, dom-events, formulare-datenmodelle, api-kommunikation, state-management. Der Build fand einen Schemafehler, den der Agent übersehen hatte (state-management: Interviewfrage ohne detail), behoben. Geprüft auf dem Build: 2570 Codeblöcke im Kurs ohne Fehler, tsc ok, 1093 Sprungmarken ok, axe 0 und kein Überlauf bei 375 hell und 1280 dunkel; Demo-Höhen in allen Kombinationen und Knopf-Abfolgen höchstens 635 px; Event-Labor (echtes DOM in der Demo) im Browser durchgespielt. Lektionen 46–48 (19.12.2026, noch nicht veröffentlicht): best-practices, fehler-debugging, interviewvorbereitung. Damit sind alle 48 Lektionen des Kursplans geschrieben. interviewvorbereitung: Fragen nach Stufe mit zugeklappten Antworten, Codeanalyse, Fehlersuche, Refactoring, eigene Utility Types, fünf Coding Challenges mit Typtests, Abschlusstest mit 48 Fragen (eine je Lektion, jede mit Link); keine Punkte, keine Interviewstatistiken. Prüfskript: jetzt eine Twoslash-Instanz pro Lektion, weil gleichnamige virtuelle Dateien (cart.ts in best-practices und declaration-files) sich im Gesamtlauf störten; der Build war nicht betroffen. Geprüft auf dem Build: Schema ok (257 Lektionen), 2752 Codeblöcke ohne Fehler, tsc ok, 1163 Sprungmarken ok, axe 0 und kein Überlauf bei 375 hell und 1280 dunkel (auch /wissenstest/); Demo-Höhen höchstens 578 px; Quiz im Browser beantwortet. Die Interview-Seite ist bei 375 px etwa 83 Bildschirme lang (andere TS-Lektionen 71–88). Lektionen 21–48 veröffentlicht am 19.12.2026.

Karteikarten TypeScript (19.12.2026): alle 48 Lektionen haben `notes` (10–12 Karten, zusammen 538), geschrieben aus der jeweiligen Lektion (Auftrag scratchpad/brief-ts-notes.md). Die Karteikarten-Ansicht reicht `twoslash: true` jetzt an die Hervorhebung weiter (src/lib/notes.ts): Karten zeigen echte Typen und Fehler wie die Lektion. Zweiter Durchgang mit frischen Prüfern: jede Karte gegen die Compiler-Ausgabe (Hilfsskript scratchpad/notes-dump.mjs schreibt Karte und Twoslash-Ergebnis nebeneinander) und gegen den Lektionstext; rund 60 Karten korrigiert, meist zu allgemein formulierte Regeln (etwa „nur satisfies findet Tippfehler“ gilt nur für Record<string, …>, TS2584 kommt bei fehlendem dom), dazu zu lange Codezeilen. Geprüft auf dem Build: Schema ok, alle Codeblöcke ohne Fehler, axe 0 und kein Überlauf auf /karteikarten/ und allen 48 TS-Karteikartenseiten bei 375 hell und 1280 dunkel.

Überarbeitung im Erklärstil (18.12.2026, noch nicht veröffentlicht): Der Nutzer fand die Stufen-Lektionen zu knapp und wollte den Stil der ursprünglichen Lektionen zurück (einfachere Sprache, mehr Beispiele je Konzept, Vergleiche mit Tabelle und Code nebeneinander). Regeln im Abschnitt „Erklärstil“ in `docs/TYPESCRIPT.md`; Pilot generics-einfuehrung vom Nutzer freigegeben („Ja, so umbauen“), danach alle 19 übrigen Lektionen in vier Runden umgebaut. Kein `<Stufe>`, keine „Zeile n“-Listen mehr; `summary` überall reiner Text ohne Backticks. arrays-tuples nutzt jetzt englische Bezeichner.
- **TypeScript 7.1** ist seit 17.12.2026 stabil und jetzt Grundlage des Kurses. Gemessen 7.0.2 gegen 7.1.2: Standard-`target` es2026 statt es2025, `tsc --noEmit` mit Fehlern endet mit 2 statt 1, sonst gleiche Meldungen und Ausgaben. 7.1 hat eine neue, andere JS-API (`typescript/sync`); die Build-Prüfung bleibt bei 6.0.3. Wo 6.0 und 7.1 verschiedene Fehlercodes melden (TS2345 gegen TS2741/TS2739 bei Argumenten, TS6133 gegen TS6196, TS2320 einmal gegen zweimal), steht es in der Lektion.
- **Zentrale Korrekturen:** `.pair-compare` mit drei und mehr Spalten steht ab 900 px untereinander; Tabellen brauchen eine nicht leere erste Kopfzelle (axe `empty-table-header`); Links aus Frontmatter-Texten (Interview, Übungen, Quiz) auf geplante Lektionen werden wie im MDX-Text zu „geplant“-Text statt 404-Link (`src/lib/mini-md.ts`; vorher 24 tote Links live).
- **Geprüft auf dem Build:** 1238 Codeblöcke ohne Fehler, tsc ok, 461 Sprungmarken zwischen Seiten ohne Fehler (`scratchpad/anchor-check.mjs`), axe 0, kein Überlauf und Demo-Höhen ok bei 375 hell und 1280 dunkel auf allen 20 Lektionen und der Themenseite; Interfaces-Demos in allen Zuständen höchstens 634 px.

## Thema JavaScript (ab 19. Dezember 2026)

Auftrag des Nutzers (19.12.2026): 16 Kategorien, 48 Lektionen, nur JavaScript in den Beispielen, für Entwickler mit Erfahrung und Interviewvorbereitung. Vorher gab es keine JavaScript-Lektionen, nur den geplanten Themeneintrag. Kursplan `src/data/curriculum/javascript.ts`, Regeln, Erklärstil (mit dem Closure-Beispiel des Nutzers) und Pflichtinhalte je Lektion in `docs/JAVASCRIPT.md`. Thema ist seit Runde 1 „aktiv“ mit neuer Beschreibung; verlinkt sind nur fertige Lektionen, die übrigen stehen als „geplant“ ohne Link. Agenten-Auftrag: scratchpad/brief-js-neu.md.

Infrastruktur (19.12.2026):
- **Echte Konsolenausgaben:** `scripts/check-js.mjs` (`npm run check:js`) prüft die Syntax aller js-Blöcke und führt Blöcke mit `js run` / `js run module` (Frontmatter: `run: true` / `run: module`) in einem eigenen Node-Prozess aus (`scripts/js-runner.mjs`). Die Ausgabe muss zu den Kommentaren passen: hinter der console-Zeile, als `// Ausgabe:`-Abschnitt am Blockende oder als angekündigter `Uncaught …`-Fehler. Gegenproben mit absichtlich falschen Ausgaben, fehlender Ankündigung, Modus Modul und Syntaxfehler schlagen wie erwartet an.
- **CodeStepper** (`src/components/react/code-stepper/`, `src/styles/code-stepper.css`): Schritt-für-Schritt-Ausführung mit Zurück/Weiter/Abspielen/Pause/Zurücksetzen/Tempo, Pfeiltasten, aktueller Zeile und Erklärung als Live-Region. Panels: Call Stack, Scopes, Speicher mit Referenzen, Warteschlangen, Tabelle, Prototype Chain, Konsole. Die Schritte sind reine Daten in `*.steps.ts`; check-js vergleicht ihre Konsolenzeilen mit der echten Ausgabe. Am Handy auf höchstens 629 px gebracht (Closure-Beispiel, 9 Schritte), Layout per Container Query.
- **Schema:** Übungen auch mit `Einfach/Mittel/Anspruchsvoll`, Interviewstufen auch `Junior/Professional/Senior`, Quiz-Arten `Reihenfolge` und `Mehrfachauswahl`, Code-Objekte mit `run`. Ältere Themen unverändert.

**Runde 1 (Kategorien 01–02, Lektionen 01–06): fertig, nicht veröffentlicht (20.12.2026).** wie-javascript-funktioniert, variablen-datentypen, operatoren-kontrollstrukturen, type-coercion, equality-vergleiche, truthy-falsy. Je Lektion Schrittfolgen (`*.steps.ts`) und eigene Demos (`*Playgrounds.tsx`, CSS `src/styles/demos/js-*.css`), Übungen in drei Stufen, Interviewfragen Junior/Professional/Senior, Wissenstest.
- Prüfungen: check-js 379 Codeblöcke (310 ausgeführt, 7 nocheck), 11 Schrittfolgen, 0 Fehler; Schema 263 Lektionen ok; tsc ok; Build ok; Anker 127, 0 Probleme; axe/Überlauf/Höhe (run3) auf /javascript/, /, /themen/ und allen 6 Lektionen bei 375 hell und 1280 dunkel ohne Befund.
- Höhe: alle 19 Demos und Schrittfolgen in **jedem** Zustand (alle Schritte, Auswahlen, Radios, Regler) gemessen: höchstens 636 px bei 375, 606 px bei 1280.
- Zentrale Stepper-Änderungen dafür: Kicker entfernt (Titel trägt „Schritt für Schritt“ als sr-only), Aufgabe steht im ersten Erklärschritt, Hinweis „Vereinfachtes Modell“ zugeklappt im Kopf, Speicher immer zweispaltig, Konsole höchstens 84 px mit Mitscrollen, Code am Handy 122 px / Desktop 260 px, Innenabstand 12 px, Badge-Farbe fest #b8105c (Kontrast dunkel), Tabellen-Region mit eindeutigem Namen.
- Einzelne Kürzungen: Engine-Demo (Beschriftungen, Texte, Stufenhöhe), `||`/`??`-Demo zeigt nur den Fehlertyp statt der browserabhängigen Meldung, const-Schrittfolge ohne `length`-Zeile, zwei Schlusstexte kürzer.
- Hinweis Build: Läuft der Preview-Server (`pagefind --serve` auf `out/`) während `npm run build`, bleibt Pagefind beim Parsen hängen. Vor dem Build den Preview-Server stoppen.

**Runde 2 (Kategorien 03–04, Lektionen 07–12): fertig, nicht veröffentlicht (20.12.2026).** values-references, mutability, garbage-collection, scope-lexical-environment, hoisting-tdz, execution-context-call-stack. Brief vorher um Höhenregeln aus Runde 1 ergänzt (Titel ≤ 30 Zeichen, Schritttexte ≤ 110, Speicher ≤ 4 Variablen/3 Objekte, Konsole ≤ 4 Zeilen, Demo-Texte ≤ 120, keine browserabhängigen Fehlermeldungen in der Oberfläche).
- Prüfungen (alle 12 Lektionen): check-js 690 Codeblöcke (535 ausgeführt, 8 nocheck), 23 Schrittfolgen, 0 Fehler; Schema ok; tsc ok; Build ok; Anker 257, 0 Probleme; run3 auf /javascript/, /, /themen/ und 12 Lektionen bei 375 hell und 1280 dunkel ohne Befund; alle 38 Demos und Schrittfolgen in jedem Zustand ≤ 640 px bei 375 und 1280.
- Erste Messung: 9 von 19 neuen Visualisierungen zu hoch (bis 780 px). Die Agenten haben ihre Dateien gekürzt (weniger Objekte/Variablen pro Schritt, Auswahllisten statt zweier Umschalterreihen, kürzere Texte).
- Zentral: Speicher-Panel ab 400 px Breite einspaltig (Variablen in einer Zeile, Objekte nebeneinander; am Desktop bis zu 70 px niedriger); bei Marke „entfernt“ entfällt die Marke „nicht erreichbar“; `task` im Playground optional (vorher leeres Element bzw. per CSS versteckte Aufgaben).
- docs/JAVASCRIPT.md: Fehler-Kommentar nie hinter `console.log` (das Prüfskript liest ihn sonst als Ausgabe).

**Runde 3 (Kategorien 05–06, Lektionen 13–18): fertig, nicht veröffentlicht (20.12.2026).** funktionen, callbacks-higher-order, closures (übernimmt die Pilot-Schrittfolge `counterClosure`), this-keyword, arrow-functions-this, call-apply-bind.
- Prüfungen (alle 18 Lektionen): check-js 1040 Codeblöcke (806 ausgeführt, 10 nocheck), 34 Schrittfolgen, 0 Fehler; Schema ok; tsc ok; Build ok; Anker 385, 0 Probleme; run3 auf /javascript/, /, /themen/ und 18 Lektionen ohne Befund; die 18 neuen Visualisierungen in jedem Zustand ≤ 640 px (höchstens 638 bei 375, 618 bei 1280).
- Erste Messung: 7 Schrittfolgen zu hoch (bis 880 px), alle mit Call Stack und Speicher im selben Schritt. Agenten haben gekürzt (je Schritt entweder Stack oder Speicher, ≤ 2 Variablen pro Rahmen, lange Fehlermeldung als `err.name` geloggt und im Text erklärt).
- run3 klappt im dunklen Modus alle `details` auf, also auch „Vereinfachtes Modell“: zwei Hinweise gekürzt. Neue Regel im Brief: `note` ≤ 180 Zeichen; nie Stack und Speicher mit mehreren Einträgen im selben Schritt.
- Korrigiert: arrow-functions-this verwies für den Zeilenumbruch vor `=>` auf funktionen, das ihn nicht erklärt; Satz angepasst (SyntaxError mit Node geprüft).

**Veröffentlicht (21.12.2026):** Lektionen 01–18 mit Commit d9d856ab, gh-pages 2c29f651; alle Seiten 200, Schrittfolge live geprüft. Hinweis Deploy: `git add -A` im gh-pages-Klon brach einmal mit Exit 128 ab; mit `git -c core.autocrlf=false add -A` lief es durch.

**Runde 4 (Kategorien 07–08, Lektionen 19–24): fertig, nicht veröffentlicht (21.12.2026).** objekte-properties, prototypen-vererbung, klassen-oop, arrays-grundlagen, map-filter-reduce, funktionale-programmierung.
- Prüfungen (alle 24 Lektionen): check-js 1438 Codeblöcke (1135 ausgeführt, 12 nocheck), 45 Schrittfolgen, 0 Fehler; Schema ok; tsc ok; Build ok; Anker 532, 0 Probleme; run3 auf /javascript/, /, /themen/ und allen 24 Lektionen ohne Befund; Messung aller Zustände ≤ 640 px (höchstens 627 bei 375).
- Erste Messung: 6 Visualisierungen zu hoch (bis 783 px), vor allem die Prototype Chain. Zentral: Kettenkästen zeigen Name und Eigenschaften nebeneinander, engere Abstände (`code-stepper.css`); Agenten haben Code, Konsole und Eigenschaften je Ebene gekürzt.
- Zentral behoben: Quiz-Antworten brechen um (`.quiz-opt` mit `min-width: 0` und `overflow-wrap: anywhere`; lange Ausdrücke ohne Code-Format verbreiterten die Seite); Zeilennummer auf der aktuellen Stepper-Zeile heller (Kontrast 3,9 → 6,4:1); im Prüf-Runner gibt `console.log` jetzt `undefined` zurück wie im echten JavaScript.
- objekte-properties nutzte dasselbe CSS-Präfix wie operatoren-kontrollstrukturen (`jsop-`), umbenannt in `jsobj-`. Prototyp-Demo: blasse Kästen per `opacity` hatten zu wenig Kontrast, jetzt dünner Rahmen.

**Kürzere Lektionen (Wunsch des Nutzers, 21.12.2026):** TypeScript-Lektionen waren verständlich, aber zu lang (Schnitt ~6.800 Wörter, JS Runden 1–4 ~5.700). Ab Runde 5 gilt in docs/JAVASCRIPT.md „Länge“: ≤ ~3.000 Wörter, pro Konzept meist zwei Beispiele, schlankeres Frontmatter (3 Übungen, 4–5 Interviewfragen, 5–6 Quizfragen). Ältere Lektionen sind noch lang; Kürzen nur auf Wunsch.

**Runde 5 (Kategorien 09–10, Lektionen 25–30): fertig, nicht veröffentlicht (21.12.2026).** map-set (2.373 Wörter), strings-numbers (2.585), date-intl-regex (2.459), sync-async (2.260), event-loop (2.381), promises (2.337).
- Prüfungen (alle 30 Lektionen): check-js 1609 Codeblöcke (1254 ausgeführt, 12 nocheck), 53 Schrittfolgen, 0 Fehler; Schema ok; tsc ok; Build ok; Anker 643, 0 Probleme; run3 auf /javascript/, /, /themen/ und allen 30 Lektionen: nur Map/Set-Demo zu hoch (666 px), gekürzt auf 631; alle anderen Zustände ≤ 630.
- check-js startet den Runner jetzt mit `TZ=Europe/Berlin` (feste Ausgaben für Date-Beispiele).
- Fakten nachgeprüft: Temporal laut MDN „Baseline 2026, Newly available“ seit Dezember 2026; Promise.withResolvers ES2024 laut TC39-Liste; Node beendet bei unbehandelter Rejection seit v15 den Prozess (Quelle Node-Doku).

**Runde 6 (Kategorien 11–12, Lektionen 31–36): fertig, nicht veröffentlicht (21.12.2026).** async-await (2.686 Wörter), fetch-http (2.500), async-praxis (2.989), dom-manipulation (2.660), event-handling (2.570), event-propagation (2.643).
- Sicherheitsregel: kein Beispiel und keine Demo ruft einen echten Server auf; Fetch-Code nutzt ein nachgebautes `fetch` mit echten `Response`-Objekten; DOM-Demos arbeiten nur in ihrer eigenen Insel mit vorgegebenem Inhalt (`innerHTML` nur mit einer Konstanten).
- Prüfungen (alle 36 Lektionen): check-js 1761 Codeblöcke (1320 ausgeführt, 13 nocheck), 60 Schrittfolgen, 0 Fehler; Schema ok; tsc ok; Build ok; Anker 754, 0 Probleme; run3 auf /javascript/, /, /themen/ und allen 36 Lektionen ohne Befund.
- Erste Messung: PropagationPlayground 667 px bei 375 (jetzt höchstens 557 in allen Kombinationen) und Stepper `searchRequestId` 650 px bei 1280 mit offener Notiz (Notiz und Schritttexte gekürzt). Die Live-Collection-Schrittfolge (nur Browser) im echten Browser nachgeprüft: Monitor bleibt, Ausgabe `1`.

**Veröffentlicht (21.12.2026):** Lektionen 19–36 mit Commit 8c19f3d0, gh-pages e7fc0360; alle Seiten 200, Übersicht verlinkt 36 Lektionen, Suche erreichbar, Event-Loop-Stepper live geprüft.
- **Zwischenfall beim Deploy:** `git add -A` im gh-pages-Klon brach mit „Permission denied“ beim Schreiben eines Objekts ab. Weil die Ausgabe durch `grep` lief, ging der Fehler im Exit-Code verloren; ein **leerer** Commit (27ea79cf) wurde gepusht, die Seite war kurz ohne Dateien. Der zweite Versuch lief durch (e7fc0360, 4346 Dateien). Ab jetzt vor dem Push prüfen: `git ls-tree -r --name-only HEAD | wc -l` muss der Dateizahl in `out/` entsprechen; `git add` nie in eine Pipe ohne `pipefail`.

**Runde 7 (Kategorien 13–14, Lektionen 37–42): fertig, nicht veröffentlicht (21.12.2026).** browser-storage (2.599 Wörter), browser-apis (2.459), web-workers (2.348), module (2.920), error-handling (2.592), debugging (2.736).
- Sicherheitsregel: Demos fassen nie den echten localStorage, sessionStorage, Cookies oder IndexedDB an (die Seite speichert dort den Lernfortschritt), sondern einen nachgebauten Speicher; keine Änderung von URL/History, keine Zwischenablage, kein Standort, kein Service Worker. Der echte Worker in web-workers entsteht aus einer Blob-URL mit festem Code und wird beim Verlassen beendet. Per grep und im Browser geprüft (0 Service-Worker-Registrierungen).
- Prüfungen (alle 42 Lektionen): check-js 1910 Codeblöcke (1388 ausgeführt, 13 nocheck), 66 Schrittfolgen, 0 Fehler; Schema ok; tsc ok; Anker 876, 0 Probleme; Messung aller Zustände ≤ 636 px; run3: nur eine leere Tabellen-Kopfzelle in browser-apis (behoben).
- Im Browser nachgeprüft: Hash-Navigation löst `popstate` und `hashchange` aus (Angabe in browser-apis stimmt).
- Build: `next build` war diesmal langsamer, das Gesamt-Timeout von 580 s lief während Pagefind ab; Pagefind einzeln lief in 113 s durch. Beim Deploy mehr Zeit einplanen bzw. im Hintergrund bauen.

**Runde 8 (Kategorien 15–16, Lektionen 43–48): fertig, nicht veröffentlicht (21.12.2026). Damit sind alle 48 JavaScript-Lektionen geschrieben.** iterators-generators (2.550 Wörter), proxy-reflect (2.759), design-patterns (2.987), clean-code (3.033), typische-fehler (2.396), interviewvorbereitung (2.729; Abschlusstest mit 12 Quizfragen über den ganzen Kurs).
- Lernende tippen nie eigenen Code: Challenges werden durch Nachdenken, Auswählen und Aufdecken gelöst; Demos führen nur festen Code aus.
- Minifier-Falle: In typische-fehler wurde der TDZ-Fall im Produktions-Build falsch angezeigt (`undefined` statt `ReferenceError`), weil der Minifier `let` zu `var` umbaut. Behoben: Der feste, angezeigte Code-Text läuft über `new Function` (keine Eingabe, keine CSP auf der Seite). Bei künftigen Demos, die Engine-Verhalten zeigen (TDZ, Hoisting), nicht dem gebündelten Code vertrauen, sondern im Produktions-Build prüfen.
- Höhen: drei Schrittfolgen waren bei 375 px zu hoch (Proxy 650, Observer 663, Promise.all 669) und die Pub/Sub-Grafik bei 1280 px (660, wuchs mit der Breite). Behoben durch kompaktere Memory-Panels, nur eine Markierung pro Schritt, eine überflüssige Notiz weniger und max-width 340 px für die Grafik. Danach alle Zustände ≤ 637 px.
- Prüfungen: check-js 2095 Codeblöcke (1523 ausgeführt, 13 nocheck), 70 Schrittfolgen, 0 Fehler; Schema ok (48); tsc ok; Anker 1059, 0 Probleme; run3 alle 48 Seiten ohne axe-Befund.
- Build dauert inzwischen 190–310 s (inkl. Pagefind); im Hintergrund bauen.

Runden 7 und 8 veröffentlicht (21.12.2026): main bdb50921, gh-pages f03e8fa7 (4519 Dateien, vor dem Push geprüft); live alle 48 Lektionen 200, TDZ-Fall online geprüft.

Karteikarten JavaScript (21.12.2026): alle 48 Lektionen haben `notes` (8–12 Karten, zusammen 523), geschrieben aus der jeweiligen Lektion (Auftrag scratchpad/brief-js-notes.md). Neues Hilfsskript scratchpad/notes-js-run.mjs führt den JS-Code jeder Karte mit Node aus und zeigt die echte Ausgabe; Karten mit Browser-Code beginnen mit `// im Browser` und übernehmen ihre Ausgaben aus der Lektion. Zweiter Durchgang mit frischen Prüfern (scratchpad/brief-js-notes-review.md): Ausgaben ins Format der Lektion (`['a', 'b']` statt Node-`[ 'a', 'b' ]`), zu allgemeine Regeln („nie“, „nur“, „immer“) auf das Maß der Lektion zurückgenommen, Karten, deren Code nicht zeigte, was der Text sagt, umgebaut, lange Zeilen umbrochen. Geprüft: Schema ok; nur das Feld `notes` geändert (Skriptvergleich mit HEAD); alle 523 Karten laufen, die 5 Fehler darin sind gewollt und angekündigt; Build ok; axe und Überlauf auf /karteikarten/ und allen 48 JS-Karteikartenseiten bei 375 hell und 1280 dunkel.

Karteikarten wie ein Kurs (22.12.2026, Wunsch des Nutzers: „Weiter“ zum nächsten Thema): Jede Karteikarten-Seite zeigt „Thema · Lektion n von N“, oben eine kleine Leiste (Alle Karteikarten, Zurück, Weiter) und unten dieselbe Blätter-Navigation wie die Lektionen (Titel der Nachbarlektion, nach der letzten „Geschafft: Zur Übersicht“). Reihenfolge wie im Kurs (getLessons). Die Übersicht /karteikarten/ nummeriert die Lektionen (ol) und hat je Thema „Bei Lektion 1 starten“. Gilt für alle Themen. Geprüft: tsc ok, Build ok, Klick-Test im Browser, axe und Überlauf bei 375 hell und 1280 dunkel auf der Übersicht und Stichproben (JS Anfang/Mitte/Ende, CSS, TS).

## Thema React (ab 29. Dezember 2026)

Vom Nutzer am 29.12.2026 freigegeben: 13 Kategorien, 48 Lektionen, React 19.3 mit TypeScript, für erfahrene Entwickler und Interviewvorbereitung. Kursplan `src/data/curriculum/react.ts`, Regeln, geprüfte Fakten und die acht Runden in `docs/REACT.md`. Thema ist seit Runde 1 `active`.

Infrastruktur: Twoslash prüft jetzt auch `tsx` mit der automatischen JSX-Umwandlung (`src/lib/twoslash-config.ts`). `npm run status` erkennt Kurspläne in der Kurzform `t(…)` (JavaScript zeigte dort 0/0). Die Demos laufen mit echtem React. Ergebnisse, Warnungen und Renderzahlen kommen aus Läufen mit `scratchpad/react-run.mjs` (Entwicklung, Produktion, StrictMode), Auftrag an die Agenten in `scratchpad/brief-react.md`.

**Runde 1 (Lektionen 01–06): geschrieben, nicht veröffentlicht (29.12.2026).** was-ist-react, jsx, komponenten-props, bedingungen-listen, events, use-state. Je 2.200–2.900 Wörter, 2–3 Demos, 10–12 Karteikarten gleich mit, dazu Interviewfragen, Übungen und Wissenstest.
- **Geprüft:** alle sechs vollständig gegengelesen, 220 Codeblöcke mit dem Compiler ohne Fehler, Schema und tsc ok. Auf dem Build: 17 Demos in allen Zuständen höchstens 625 px bei 375 px, axe und Überlauf bei 375 und 1280 auf 15 Seiten (Lektionen, ihre Karteikarten, Themenseite, Themen- und Karteikarten-Übersicht) ohne Befund, 97 Sprungmarken ohne Fehler, Grafiken am Handy-Format angesehen.
- **Behoben:** In use-state fehlten die Importe von `Callout` und `Deeper`. Das fiel erst im Build auf. `scratchpad/mdx-check.mjs` meldet Komponenten ohne Import jetzt schon vorher.

**Runde 2 (Lektionen 07–12): geschrieben, nicht veröffentlicht (29.12.2026).** state-snapshot-batching, objekte-arrays-state, state-struktur, render-commit, reconciliation-key, reine-komponenten-strictmode. Je 2.100–2.700 Wörter, 2–4 Demos, 9–11 Karteikarten.

- Alle sechs Lektionen vollständig gegengelesen. 182 Codeblöcke ohne Fehler, Schema und tsc ok.
- Testbuild ok: 19 Demos bei 375 px höchstens 612 px hoch, axe und Überlauf bei 375 und 1280 px auf 17 Seiten (34 Prüfungen) ohne Befund, 183 Sprungmarken und 378 Inhaltsverzeichnisse ohne Probleme.
- Klassen-Präfixe je Lektion müssen eindeutig sein (`rrk` war doppelt, reine-komponenten-strictmode nutzt jetzt `rksm`).

**Runde 3 (Lektionen 13–18): geschrieben, nicht veröffentlicht (29.12.2026).** refs-dom, use-effect, effect-abhaengigkeiten, kein-effect, use-layout-effect, eigene-hooks. Je 1.900–2.900 Wörter, 3 Demos, 9–11 Karteikarten.

- Alle sechs Lektionen vollständig gegengelesen. 192 Codeblöcke ohne Fehler, Schema und tsc ok. In use-state (Übung 2) die Folge für den Nutzer ergänzt.
- Testbuild ok: 18 Demos bei 375 px höchstens 608 px hoch, axe und Überlauf bei 375 und 1280 px auf 17 Seiten (34 Prüfungen) ohne Befund, 277 Sprungmarken und 384 Inhaltsverzeichnisse ohne Probleme.

**Runde 4 (Lektionen 19–24): geschrieben, nicht veröffentlicht (29.12.2026).** use-reducer, context, react-typescript, komposition-muster, portale-dialoge, fehler-abfangen. Je 2.200–2.900 Wörter, 3 Demos, 10–11 Karteikarten.

- Alle sechs Lektionen vollständig gegengelesen. 206 Codeblöcke ohne Fehler, Schema und tsc ok. Verschachtelte Dialoge (`onClose` kommt in React auch beim äußeren an) mit echtem React nachgeprüft.
- Testbuild ok: 18 Demos bei 375 px höchstens 623 px hoch, axe und Überlauf bei 375 und 1280 px auf 15 Seiten (30 Prüfungen) ohne Befund, 383 Sprungmarken und 390 Inhaltsverzeichnisse ohne Probleme.

**Runde 5 (Lektionen 25–30): geschrieben, nicht veröffentlicht (29.12.2026).** klassenkomponenten, formulare, actions, formulare-praxis, daten-laden, suspense-use. Je 2.400–2.750 Wörter, 3 Demos, 10–11 Karteikarten.

- Geprüft: 184 Codeblöcke ohne Fehler, Build, 18 Demos höchstens 629 px bei 375 px, axe hell/dunkel bei 375 und 1280 px ohne Befund, alle Sprungmarken, Grafiken am Handy angesehen.
- React Hook Form ist nicht installiert: Der Code in `formulare-praxis` folgt der offiziellen Doku (Version 7), die Typen sind mit `declare` nachgebildet, ausgeführt wurde er nicht.
- Absprache zwischen den Lektionen: React leert unkontrollierte Felder nach jeder Action, die keinen Fehler wirft (auch bei zurückgegebenem Fehler). Beim Laden setzt `key` den State zurück, nicht ein Setter im Effect (Lint-Regel `set-state-in-effect`). `tanstack-query` soll dem nicht widersprechen.
**Runde 6 (Lektionen 31–36): geschrieben, nicht veröffentlicht (29.12.2026).** tanstack-query, memo, react-compiler, concurrent-rendering, messen-verbessern, view-transition-activity. Je 2.330–2.400 Wörter, 3 Demos, 9–12 Karteikarten.

- Alle sechs vollständig gegengelesen, ohne Änderungen. Geprüft: 159 Codeblöcke ohne Fehler, Schema, tsc, Build, 18 Demos höchstens 621 px bei 375 px, axe hell/dunkel bei 375 und 1280 px ohne Befund, alle Sprungmarken, Grafiken am Handy angesehen.
- TanStack Query ist nicht installiert: Der Code folgt der offiziellen Doku (5.109), die Typen sind mit `declare` nachgebildet, ausgeführt wurde er nicht. Die Demos sind als vereinfachtes Modell benannt.
- React Compiler ist nicht installiert: Ausgaben und Meldungen stammen aus dem offiziellen Playground (29.12.2026). Die Demos führen diese Ausgabe mit `react/compiler-runtime` aus React 19 aus. Einrichtung für Vite und ESLint nur nach Doku.
- Doku und Verhalten weichen in 19.3.1 an zwei Stellen ab: unabhängige Transitions (steht im Text) und `lazy` in einer Komponente (State blieb im Test erhalten, die Lektion nennt den Verlust nur als Warnung der Doku).
**Runde 7 (Lektionen 37–42): geschrieben, nicht veröffentlicht (29.12.2026).** state-strategie, zustand-redux-toolkit, react-router, ssr-hydration, server-components, server-functions. 2.350–2.960 Wörter, 2–4 Demos, 10–12 Karteikarten.

- Alle sechs vollständig gegengelesen, eine tote Sprungmarke in einer Demo behoben. Geprüft: 179 Codeblöcke ohne Fehler, Schema, tsc, Build, 18 Demos höchstens 616 px bei 375 px, axe ohne Befund, Sprungmarken, Grafiken am Handy angesehen.
- Zustand (5.1.1), Redux Toolkit (2.17) und React Router (8.5.5) sind nicht installiert: Code nach offizieller Doku, Typen mit `declare`, nicht ausgeführt. Die Store-Demos benutzen einen eigenen kleinen Store mit echtem `useSyncExternalStore`.
- Die Demos in ssr-hydration hydrieren echt. Ihr Server-HTML ist fest eingetragen: Wer eine Demo-Komponente ändert, muss es neu erzeugen (Kommentar in der Datei).
- server-functions nennt auch die zweite kritische Lücke vom 14.10.2026 (CVE-2026-126187), nachgeprüft in den GitHub-Advisories von React.
**Runde 8 (Lektionen 43–48): geschrieben (29.12.2026). Damit ist der React-Kurs vollständig (48 von 48), der Nutzer hat das Veröffentlichen am selben Tag freigegeben.** nextjs, react-testen, architektur-styling, typische-fehler, interviewvorbereitung (je 2.230–2.870 Wörter, 2–3 Demos, 10–12 Karteikarten) und abschlusstest (57 Fragen in 10 Bereichen, 22 davon mit echter Messung in React).

- Alle sechs vollständig gegengelesen, auch alle 57 Fragen. Vier Testfragen und drei Demos gekürzt, damit sie am Handy unter 640 px bleiben. Geprüft: 141 Codeblöcke ohne Fehler (2 weitere ohne Prüfung), Schema, tsc, Build, axe, 820 Sprungmarken.
- Durchgang über den ganzen Kurs: 97 Seiten bei 375 px ohne Konsolenfehler und ohne seitliches Scrollen, 140 Demos im Startzustand höchstens 621 px.
- Vitest, Testing Library, user-event und MSW (Version 3) sind nicht installiert: Code nach offizieller Doku, nicht ausgeführt. Next.js-Verhalten nach der Doku 16.5, nicht an einem laufenden Server geprüft.
- Danach korrigiert (29.12.2026): `css/scoping-ansaetze` und `css/css-architektur-begruenden` nannten für CSS-in-JS nur Client Components. styled-components läuft laut eigener Doku seit 6.3 auch in Server Components, dort ohne `ThemeProvider`.
- Next.js und `@next/mdx` von 16.5.0 auf 16.5.3 aktualisiert (29.12.2026, nur Fehler- und Sicherheitskorrekturen).
- **Nächster Schritt:** Testing ist geschrieben (siehe unten), danach fehlt nur noch das Thema Web-Sicherheit.

## Thema Testing (seit 29. Dezember 2026)

Kursplan: `src/data/curriculum/testing.ts`, 8 Kategorien, 32 Lektionen, ohne Framework, mit Vitest und Playwright. Regeln, geprüfte Fakten und die fünf Runden: `docs/TESTING.md`. Brief für Agents: Scratchpad `brief-testing.md`.

| Runde | Lektionen | Stand |
|---|---|---|
| 1 | warum-testen, testarten, erster-test, matcher, gute-tests, testfaelle | fertig, 29. Dezember 2026 |
| 2 | setup-testdaten, async-testen, zeit-zufall, tdd, test-doubles, mocks-vitest | fertig, 31. Dezember 2026 |
| 3 | testbarer-code, requests-msw, dom-testen, elemente-bedienen, browser-mode, snapshots | fertig, 31. Dezember 2026 |
| 4 | a11y-automatisch, integrationstests, contract-tests, playwright-start, locators-warten, e2e-struktur, flaky-tests | fertig, 31. Dezember 2026 |
| 5 | coverage, mutation-property, tests-in-ci, legacy-code, teststrategie, interviewvorbereitung, abschlusstest | fertig, 31. Dezember 2026 |

**Komplett: 32 von 32 Lektionen.** Der Nutzer hat das Veröffentlichen am 31. Dezember 2026 freigegeben.

- Jede Lektion hat Demos, Karteikarten, 5 Interviewfragen, 3 Übungen und 6 Quizfragen.
- **Tests im Text laufen wirklich:** `TEST_LAB=<ordner> node scripts/check-tests.mjs testing` führt jeden Block mit echtem Vitest oder Playwright aus (ganzer Kurs: 602 Blöcke, 749 Tests, davon 23 Blöcke im Browser Mode und 93 mit Playwright gegen den kleinen Shop aus `scripts/test-shop.mjs`). `check-twoslash.mjs` nimmt mit `TEST_LAB` die Typen aus demselben Ordner. Im Projekt selbst sind keine Testpakete installiert. Einrichten: `docs/TESTING.md`.
- **Testanzeige der Demos:** `src/components/playground/TestReport.tsx`. Sie ist nachgebaut, Grün und Rot rechnet die Demo mit den echten Funktionen aus.
- Geprüft nach Runde 5: 846 Codeblöcke ohne Typfehler (2 weitere ohne Prüfung), Build mit 908 Seiten, alle 79 Demos ohne Befund, die neuen bei 375 px in den durchgespielten Zuständen höchstens 639 px hoch, axe auf den neuen Lektionen und ihren Karteikarten ohne Befund (375 und 1280 px), alle Sprungmarken. `anchor-check` meldet in `playwright-start` den Link `/checkout`: Er steht nur in einem Codebeispiel.
- **Zeitlimit unter Last:** Der Gesamtlauf meldete einen roten Block in `browser-mode` (Klick auf den verdeckten Knopf, Limit 500 ms), während gleichzeitig der Build lief. Allein lief er danach dreimal grün. `check-tests.mjs` also nicht neben einem Build starten.
- **Abschlusstest:** 57 Fragen in 9 Bereichen (`TestingFinalTest.tsx`). Die dritte Ansicht heißt hier „Ausgabe“ statt „Messung“ (`measureName` in `FinalTest`), weil sie meist aufgezeichnete Läufe zeigt.
- Nicht ausgeführt: die Tasten im Watch-Modus (aus dem Vitest-Quellcode). Nur aus der Doku: Testcontainers (geprüft wurde mit PGlite, einem echten Postgres in Node), Pact und die Aussagen über Cypress. Die GitHub-Workflows in `tests-in-ci` sind nur als YAML eingelesen, nicht auf GitHub gelaufen.
- Blöcke mit absichtlich vergessenem Promise oder echtem Zufall tragen `// @norun`, weil sie den gemeinsamen Lauf stören würden (`async-testen`, `zeit-zufall`). Drei weitere in `test-doubles` enthalten nur Hilfsfunktionen oder Prüfungen ohne Test.
- Bestellung `placeOrder` mit `payment`, `mailer`, `orders` steht in `docs/TESTING.md` und gilt auch für die folgenden Lektionen.
- `test.for` oder `test.each`: Die Vitest-Doku empfiehlt `test.for` für neuen Code. So steht es in `testfaelle`, spätere Lektionen sagen dasselbe.

## Thema Performance

Kursplan: `src/data/curriculum/performance.ts` (8 Gruppen, 32 Lektionen). **Komplett: 32 von 32.** Die Gruppen „Daten und gefühlte Performance“ und „Praxis und Interview“ sind im neuen, verständlichen Stil geschrieben. Brief für Agents: Scratchpad `brief-performance.md`.

**Verständlicher Stil (11. Dezember 2026):** Der Nutzer fand die Performance-Lektionen zu komplex und technisch. Neuer Stil: mehr Visualisierungen (kleine SVG-Diagramme), leichte Sprache, höchstens ein Alltagsvergleich pro Lektion (Baustein `Analogy`), keine Normnummern im Fließtext, Sonderfälle und Interview-Tiefe im aufklappbaren Block `Deeper` („Genauer hingeschaut“). Umgebaut: performance-arten, core-web-vitals, metriken-lab-feld, devtools-performance, lighthouse-crux, performance-apis, request-weg, waterfalls-prioritaeten, http-caching (Pilot). Die übrigen 15 Lektionen bleiben vorerst im alten Stil (Wunsch des Nutzers: lieber neue Lektionen im neuen Stil). Neue Lektionen nur noch im neuen Stil.

**Best Practices (11. Dezember 2026):** Je Thema eine Lektion „Best Practices“ im neuen Stil: html/html-best-practices, css/css-best-practices, performance/performance-best-practices, accessibility/best-practices (order 10.5). Je 16 Regeln mit Code, Grafik und Link zur ausführlichen Lektion, Regel-Finder und Vorher/Nachher-Playground, 12 Karteikarten. Fakten nur aus den bestehenden Lektionen. html-best-practices verlinkt die noch geplante Lektion html/valides-html.

**Neues Lektionsformat (Wunsch des Nutzers vom 10. Dezember 2026):** In jedem `##`/`###`-Abschnitt ein kurzes Codebeispiel; statt eines großen Playgrounds 2–4 kleine direkt im passenden Abschnitt, je eine Kernaussage, 1–3 Regler, 1–3 Messwerte, bei 375×667 etwa eine Bildschirmhöhe. Vorlage: `css/flexbox-grundlagen` (Pilot, umgebaut). Bestehende Lektionen werden vorerst nicht umgebaut (Entscheidung des Nutzers).

| Lektion | Playgrounds |
|---|---|
| `performance/performance-arten` | Reaktionszeit (von einer anderen Session) |
| `performance/core-web-vitals` | LCP dieser Seite, INP in drei Phasen (Event Timing), Layout Shift mit eigener Rechnung (Wert stimmt mit Chrome überein), CLS-Session-Fenster als Rechnung; ca. 30 Fälle headless |
| `performance/metriken-lab-feld` | Navigation Timing dieser Seite, TBT-Rechner, echte Long Tasks per `longtask`-Observer; ca. 22 Fälle |
| `performance/devtools-performance` | Flame Chart aus festen Beispieldaten (Modell), Call Tree/Bottom-Up/Event Log, „Wer blockiert?“ mit User Timing; UI laut developer.chrome.com |
| `performance/lighthouse-crux` | Score-Rechner mit der Lighthouse-Formel (Quellcode), Median aus Läufen (erfundene Beispielwerte, gekennzeichnet), Labor oder Feld? |
| `performance/performance-apis` | Puffer pro Entry-Typ, ein echter Resource-Eintrag, RUM-Paket (wird nicht gesendet), p75 gegen Mittelwert; Chrome ignoriert `buffered` mit `entryTypes` still (Spezifikation: TypeError); ca. 60 Prüfungen |
| `performance/request-weg` | Rundreisen bis zum ersten Byte (Modell), verlorenes Paket HTTP/2 gegen HTTP/3 (Modell), echte Verbindungsdaten dieser Seite; TLS 1.3 nach RFC 9846 (Juli 2026, ersetzt RFC 8446) |
| `performance/waterfalls-prioritaeten` | Waterfall-Modell (Kette, `Promise.all`, preload), drei echte JSON-Requests nacheinander/parallel, Chromium-Prioritäten laut web.dev |
| `performance/http-caching` | „Ist es frisch?“ nach RFC 9111, 304-Ablauf, echte Einträge nach transferSize; GitHub Pages sendet `max-age=600` mit ETag für alle Dateien |
| `performance/cache-busting` | echter SHA-256-Dateiname, Deploy-Modell, gehashte Dateinamen dieser Seite |
| `performance/service-worker-cache` | Strategie-Simulator, Lebenszyklus (Modelle), echte Cache API im eigenen Cache `cl-demo-swc`; auf der Website wird **kein** Service Worker registriert |
| `performance/bildformate` | echter Canvas-Encoder (JPEG/WebP/AVIF per `toBlob`, Bytes auf diesem Gerät), dekodierter Speicher, Format-Wegweiser; JPEG XL laut BCD 8.1.12: Chrome 155, Firefox 158, Safari 17 |
| `performance/lcp-bild-layout-shifts` | LCP-Teilzeiten (Modell), IntersectionObserver im Scroll-Kasten, Bild ohne/mit Maßen mit echtem `layout-shift`-Eintrag |
| `performance/schrift-performance` | Schriftdateien dieser Seite, unicode-range-Prüfer (Fontsource-Bereiche), size-adjust-Rechner mit `local("Arial")`; Rechnung stimmt mit next/font-Fallback überein |
| `performance/hauptthread-long-tasks` | JS-Block gegen CSS-Animation (rAF-Lücke gemessen), JS-Menge dieser Seite, echter LoAF-Eintrag mit Auslöser und erzwungenem Layout |
| `performance/inp-verbessern` | Job am Stück gegen setTimeout/scheduler.yield, Feedback zuerst (Event-Eintrag gemessen), Worker aus fester Blob-URL, Kopieren gegen Übertragen |
| `performance/events-effizient` | Rohe Events gegen debounce/throttle/rAF, passive Listener, Delegation mit bis zu 2000 Buttons |
| `performance/speicher-memory-leaks` | Leck-Modell mit echter Buchführung, abgelöste DOM-Knoten, Map gegen WeakMap; keine Heap-Zahlen (Seite nicht cross-origin isolated) |
| `performance/third-party-skripte` | Fassade mit eigenen Stellvertreter-Dateien, Lade-Zeitpunkt (Modell), Ressourcen nach Herkunft; keine echten Fremdskripte |
| `performance/bundle-groesse` | sideEffects-Simulator (48 echte webpack-Builds ausgewertet), Import-Stil, Kompression mit `CompressionStream`, JS dieser Seite |
| `performance/code-splitting` | echter `import()` eines eigenen kleinen Moduls (eigener Chunk, Modul-Cache), Splitting-Modell, Lade-Auslöser |
| `performance/csr-ssr-ssg` | Zeitleisten-Modell CSR/SSR/SSG/ISR, echtes HTML dieser Seite gegen CSR-Hülle, Entscheidungshilfe (Faustregel) |
| `performance/hydration-streaming` | Klick vor der Hydration (Modell, 5 Strategien), Server-HTML gegen DOM ohne Mismatch (echt), Streaming-Modell, RSC-Payload dieser Seite zählen |
| `performance/navigation-bfcache` | echtes pageshow/pagehide-Log mit notRestoredReasons, Speculation-Rules-Baukasten (nur als Text, nie eingefügt), Zurück-Modell |
| `performance/requests-planen` | seriell gegen parallel (Modell), Such-Race mit AbortController/Ignorieren/Debounce, Deduplizierung |
| `performance/grosse-datenmengen` | echte Messung 100 bis 10.000 Zeilen, virtuelle Liste mit Mini-Karte, Offset gegen Cursor (Modell) |
| `performance/gefuehlte-performance` | Wartezeit vier Arten gezeigt, optimistischer Merken-Button mit Rollback, Spinner-Flackern |
| `performance/performance-antipatterns` | Mythos oder Fakt?, Finde das Antipattern |
| `performance/performance-audit` | Audit-Fahrplan nach Symptom, CPU-Verlangsamung (Modell), Vorher/Nachher-Beispiel |
| `performance/performance-interviewfragen` | Wo anfangen? (Symptom → Schritte) |
| `performance/performance-abschlusstest` | 42 Fragen aus allen 8 Bereichen, eine Frage pro Seite, Auswertung pro Bereich |

Hinweise: Der Browser-Pane läuft oft versteckt

**Behobenes Problem der Seite (10. Dezember 2026):** Jede Lektionsseite lud 53 JS-Dateien (3,3 MB roh, 1,06 MB gzip), also die Demos aller Lektionen. Ursache: eine gemeinsame Route mit Template-Literal-`import()` der MDX (Next.js teilt Client-Code nicht, wenn eine Server Component dynamisch importiert; statische Imports in derselben Route halfen auch nicht). Lösung: eine erzeugte Route pro Lektion (`scripts/gen-lesson-routes.mjs`, Seitenaufbau in `src/components/lesson/LessonPage.tsx`). Jetzt 9 Dateien, rund 196 kB gzip pro Lektionsseite. `performance/bundle-groesse` zeigt vorher und nachher.

## Veröffentlichung

Live: https://denrisk.github.io/code-learning/ (öffentliches Repo `DenRisk/code-learning`, seit 3. Dezember 2026).

Veröffentlicht wird über den Branch `gh-pages` (Pages-Quelle „Deploy from a branch“), nicht über GitHub Actions: Der lokale GitHub-Token hat keinen `workflow`-Scope und darf `.github/workflows/deploy.yml` nicht pushen. Die Workflow-Datei liegt deshalb nur lokal. Ablauf für ein Update:

1. Dev-Server stoppen, dann in Git Bash: `MSYS_NO_PATHCONV=1 BASE_PATH=/code-learning npm run build` (ohne `MSYS_NO_PATHCONV` macht Git Bash aus `/code-learning` einen Windows-Pfad).
2. `out/.nojekyll` anlegen (sonst ignoriert GitHub Pages den Ordner `_next`).
3. Inhalt von `out/` als neuen Commit auf `gh-pages` pushen. Pages baut danach in etwa 30 Sekunden.
4. Für die lokale Vorschau (Port 1414) wieder ohne `BASE_PATH` bauen.

Soll später der Workflow übernehmen: Token mit `workflow`-Scope einrichten, Workflow-Datei pushen und unter Settings > Pages die Quelle auf „GitHub Actions“ stellen.

## Architekturentscheidungen

**Themen, Kategorien, Kursplan.** Ein Thema (`src/data/topics.ts`) hat Kategorien (`groups`). Kategorien von HTML und CSS haben einen Kursplan (`outline`) mit Slug, Titel und Priorität. Accessibility hat seit 11.12.2026 einen Kursplan (`src/data/curriculum/accessibility.ts`, 12 Gruppen, 38 Lektionen); Angular ebenfalls (`src/data/curriculum/angular.ts`, 23 Gruppen, 80 Lektionen, Thema noch „planned“, bis die erste Lektion fertig ist).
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

- Die Lern-Seite selbst nutzt Tailwinds Basis-Stylesheet: `[hidden]` gewinnt dort per `!important` gegen jede `display`-Regel. In der Vorschau (LivePreview) gilt das Standardverhalten, wie in html/elemente-attribute beschrieben. Messungen zu `hidden` immer in der Vorschau machen, nicht auf der Seite.
- `form.reset()` setzt in einem DOMParser-Dokument in Chrome die Felder nicht zurück, im Hauptdokument schon.
- WHATWG nennt den Standardzustand von `button` ohne gültiges `type` inzwischen „Auto“ (wirkt wie Submit). Lektionen sagen „Standard ist submit“: im Effekt richtig.
- Agents schreiben Escape-Sequenzen in Regex manchmal als echtes Tab/Zeilenumbruch auf die Platte (Runde 13: GridAreasPlayground, vom Agent behoben). Nach jeder Runde auch nach Tabs in TSX suchen.
- Demo-CSS gilt seitenübergreifend: Next.js entfernt globales CSS beim Navigieren nicht, im Dev-Server sowieso. Klassen-Präfixe müssen eindeutig sein. In Runde 12 doppelt definiert und umbenannt: `.ap-warn` (jetzt `.apt-warn` in css-antipatterns), `.fs-warn`/`.fs-steps` (jetzt `.fsub-…` in form-submit), `.cp-warn` (jetzt `.cprop-warn` in custom-props). Nach jeder Runde nach doppelten Klassennamen in `src/styles/demos/` suchen.
- Chrome 156: `innerHTML` auf einem `div` (und auf `body`) lässt `<button>` in `<button>` verschachtelt, DOMParser mit DOCTYPE, `template.innerHTML` und `setHTMLUnsafe` trennen sie wie vom Parser verlangt. LivePreview nutzt `body.innerHTML` und würde verschachtelte Buttons zeigen. html/html-in-frameworks nutzt deshalb DOMParser mit DOCTYPE.
- `DOMParser` gibt es beim statischen Rendern auf dem Server nicht. Playgrounds, die in `useMemo` parsen, brauchen eine Abfrage `typeof DOMParser !== 'undefined'`.
- Der Browser-Pane verweigert Agents manchmal die Navigation zu localhost oder läuft versteckt (Timer gedrosselt). Agents testen dann headless mit dem installierten Playwright-Chromium über CDP.
- axe meldet in der Konsole „Blocked script execution in about:srcdoc“: axe versucht, sich in die Vorschau-iframes einzuschleusen, die Sandbox blockt das. Kein Fehler der Seite.
- MDX entfernt in jeder Folgezeile eines `{…}`-Ausdrucks bis zu zwei führende Leerzeichen (micromark-factory-mdx-expression). Code in `<CodeCompare bad={`…`} />` verlor dadurch in 70 Lektionen Einrückung. Seit Runde 11 holt `src/mdx/remark-keep-expression-indent.mjs` den Originaltext zurück (nur wenn sich beide genau um diese Leerzeichen unterscheiden). Nicht mehr von Hand ausgleichen.
- `LivePreview` fügt den Body per `innerHTML` ein. Declarative Shadow DOM (`<template shadowrootmode>`) entsteht so nicht. css/scoping-ansaetze nutzt deshalb ein eigenes iframe mit vollständigem srcdoc-Dokument (ebenfalls ohne allow-scripts).
- `LivePreview` misst nicht zuverlässig neu, wenn sich nur die Breite des iframes ändert (ResizeObserver feuert nicht oder vor dem neuen Layout). css/utility-first misst deshalb nach einer Breitenänderung selbst nach 60 und 300 ms neu. Bei Gelegenheit zentral beheben.
- `LivePreview` hat keine feste Höhe und keine Breiten-Option. Mit vh im Fluss wächst das iframe mit (css/viewport-einheiten überschreibt die Höhe per CSS), css/grid-aufgaben und css/fluide-layouts setzen die iframe-Größe selbst. Bei Gelegenheit `width`/`height`-Props ergänzen.
- React-Warnung „Can't perform a React state update on a component that hasn't mounted yet“ nach langsamer Hydration (Runde 14 auf mehreren Seiten gesehen): Das `load`-Event des iframes kam vor dem Einhängen. `LivePreview` ignoriert `onLoad` jetzt bis zum Einhängen, die Prüfung im Effekt findet das fertige iframe.
- Chrome 156 hält sich bei `text-orientation: upright` mit `direction: rtl` in vertikalen Writing Modes nicht an die Spezifikation (die erzwingt ltr). css/logical-properties zeigt das als gemessene Abweichung; bei neuen Chrome-Versionen nachprüfen.
- `@font-face` im `css`-Prop von `LivePreview` wird bei jeder Änderung neu angelegt (neue FontFace-Objekte, neues Laden, Messungen zeitweise mit Ersatzschrift). css/schrift und css/webfonts setzen ihre Schriften deshalb in ein eigenes `<style>` im iframe-Kopf, einmal pro Dokument. Bei Gelegenheit eine Option für festes Kopf-CSS in `LivePreview` ergänzen.
- `elementFromPoint` prüft in Chromium ein 1×1-px-Quadrat ab dem Punkt (gemessen in css/verlaeufe-schatten). Eine SVG-Data-URL mit `foreignObject` lässt sich in Chrome 156 in eine Canvas malen und mit `getImageData` lesen, ohne die Canvas zu sperren.
- Der Headless-Runner (Scratchpad `vpu/cdp-other.mjs`) wartet auf `.pg-computed > div`. Auf Seiten, deren Messlisten schon auf dem Server gerendert werden, ist das zu früh: eigene Wartebedingung nehmen.
- `.pg-diagram` ist auch im Dunkelmodus hell. Text und `CodeView` darin (Kopier-Button, Label) brauchen feste dunkle Farben, sonst meldet axe Kontrastfehler (Runde 15 webfonts, Runde 16 view-transitions). Umgekehrt folgt `.pg-result` dem Theme: Text darin braucht `var(--fg)`, keine feste dunkle Farbe (Runde 17 at-property).
- `LivePreview` vergleicht `body.innerHTML` mit dem `html`-Prop. Serialisiert der Browser anders (boolesche Attribute wie `popover` werden zu `popover=""`), schreibt es den Body bei jedem Effekt neu. Demos schreiben Attribute in serialisierter Form; bei Gelegenheit zentral beheben.
- Chrome 156: In einem iframe folgt `prefers-color-scheme` der Browsereinstellung, auch wenn das iframe-Element `color-scheme: dark` hat (laut CSS Color Adjust sollte es das Schema übernehmen). Vorschauen können das System-Theme nicht umschalten.
- Karteikarten-Vorschauen (`notes[].preview`) laufen in LivePreview ohne die globale reduced-motion-Regel. Animationen dort nur per Checkbox oder :hover starten, nie automatisch.
- Karteikarten-Vorschauen laden keine Dateien (29.12.2026): `src/lib/preview-media.ts` ersetzt beim Build Bilder, Videos, Audio, Untertitel und fremde iframes durch eingebaute Platzhalter mit Dateinamen. Der gezeigte Code bleibt gleich. Bei `srcset` mit `400w` oder `2x` steht nur der Name ohne Größe: Chrome nimmt von `data:`-Bildern immer das größte. Welche Datei gewählt würde, lässt sich so also nicht zeigen. `url(…)` in CSS wird nicht ersetzt, bisher kommt es in keiner Vorschau mit einer Datei vor.
- css/scroll-driven-animations: Nach dem Aus- und Einschalten von `timeline-scope` im selben Vorschau-Dokument blieb die Animation in Chrome bei Fortschritt 0. Das Labor erzeugt deshalb je Timeline-Typ und Scope ein frisches Dokument.
- `src/lib/a11y.ts`: `getStates` leitet `expanded` nicht für `summary` (aus `details.open`) und für Buttons mit `popovertarget` ab, obwohl HTML-AAM das vorsieht. html/native-statt-js berechnet das selbst.
- `CodeView` kennt kein JavaScript-Highlighting (`lang="text"` als Ausweg). Hex-Farben wie `#c62828` sind seit Runde 12 ein Token.
- Der Dev-Server wird von der App nach einiger Zeit gestoppt. Vor dem Fortsetzen pausierter Agents `preview_start next-dev` aufrufen.
- Accessibility-Lektionen haben seit 11.12.2026 Interviewfragen, Übungen und 7 Quizfragen; React-Code wurde durch frameworkfreies HTML/JS ersetzt (Wunsch: Framework-Inhalte nur in eigenen Themen).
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
