# TypeScript-Kurs: Regeln für Lektionen

Gilt zusätzlich zu `docs/DIDAKTIK.md` (Aufbau und Stil) und `docs/LEKTIONEN-SCHREIBEN.md` (Frontmatter, YAML, MDX).
Kursplan: `src/data/curriculum/typescript.ts` (16 Kategorien, 48 Lektionen).

## Zielgruppe und Rahmen

- Webentwickler mit JavaScript-Erfahrung, die TypeScript vertiefen, Lücken schließen und sich auf Interviews vorbereiten.
- Lernpfad und Nachschlagewerk zugleich: Jede Lektion muss auch einzeln verständlich sein (Begriffe beim ersten Auftreten kurz erklären, sonst verlinken).
- Frameworkunabhängig: keine Angular- oder React-Beispiele (dafür gibt es eigene Themen; dorthin darf verlinkt werden).
- JavaScript ist als Thema geplant, hat aber noch keine Lektionen. Nötiges JS-Wissen in ein, zwei Sätzen erklären.
- Grundlage ist die aktuelle stabile Version (TypeScript 7.1, seit 17. Dezember 2026) mit `strict: true`. Hängt ein Beispiel von einer Compileroption ab, steht das dabei. Versionsabhängige Features tragen „neu in 5.x“ oder Ähnliches.

## Aufbau einer TypeScript-Lektion

Der Aufbau folgt dem Abschnitt **Erklärstil** unten; er geht `docs/DIDAKTIK.md` vor, wo sich beide widersprechen. Dazu kommt:

1. **Lernziele** am Anfang: drei bis fünf Punkte „Nach dieser Lektion kannst du …“ in der ersten `##`-Sektion.
2. **Problem aus dem Entwickleralltag** zuerst, dann das Konzept als Lösung. Bei komplexen Themen die Entwicklung zeigen: einfache Lösung → Problem → naive Lösung (oft `any`) → was dabei verloren geht → das Konzept → Details → Constraints oder Erweiterung → realistischer Anwendungsfall.
3. Jede Lektion beantwortet: Was ist das, warum gibt es das, wie funktioniert es, **was sieht der Compiler** (Typebene) und **was passiert zur Laufzeit** (JavaScript nach dem Kompilieren), wann nehmen, wann nicht, Alternativen, typische Fehler.
4. **Compile-Time und Runtime** immer getrennt benennen. Typen existieren nach dem Kompilieren nicht mehr (Type Erasure). Wo es hilft, den erzeugten JavaScript-Code zeigen.
5. Interviewrelevante Stellen dezent markieren: `<Callout type="interview">` mit ein, zwei Sätzen, wie man es im Gespräch sagt.
6. Am Ende über das Frontmatter: Übungen, Interviewfragen, Zusammenfassung, Wissenstest.

## Erklärstil (verbindlich ab 18.12.2026)

Der Nutzer fand die ersten 20 TypeScript-Lektionen zu knapp und zu schematisch: „Die vorherige Darstellung und Struktur der Lektionen hat mir besser gefallen.“ Vorbild sind die ursprünglichen Lektionen der Plattform (z. B. `css/flexbox-grundlagen`): ein kurzer Einstieg, Abschnitte nach Themen benannt, viel erklärender Fließtext zwischen kleinen Codeblöcken, Vergleiche als Tabelle oder Schlecht/Gut. Die Lektionen sollen sich anfühlen wie persönlicher Unterricht durch einen erfahrenen Kollegen.

**Sprache**
- Kurze Sätze, keine Verschachtelung, natürlich und persönlich mit „du“. Wie ein Kollege, der einem anderen Entwickler etwas erklärt: nicht kindlich, keine übertriebenen Metaphern.
- Der Leser kann programmieren, sieht das TypeScript-Konzept aber zum ersten Mal. Fachbegriffe erklären, **bevor** sie benutzt werden.
- Nicht: „Generics ermöglichen die Erstellung wiederverwendbarer Komponenten unter Beibehaltung der Typsicherheit.“ Sondern: „Stell dir vor, du möchtest eine Funktion schreiben, die einen Wert entgegennimmt und wieder zurückgibt. Für einen String ist das einfach: …“

**Erklären statt definieren**
- Zu jedem neuen Konzept, soweit es passt: Was bedeutet das? Warum brauche ich das? Welches Problem habe ich ohne? Wie funktioniert es? Wie liest TypeScript diesen Code? Warum funktioniert die Lösung? Was passiert, wenn ich etwas ändere? Wann nehme ich das im Projekt, wann nicht?
- Keine Gedankenschritte überspringen, auch scheinbar selbstverständliche nicht. Erst das Problem, dann die Lösung; der Leser soll immer sehen, warum der nächste Schritt sinnvoll ist.
- Code wird im Fließtext erklärt: ein, zwei Sätze davor (was wir vorhaben), danach die Erklärung der wichtigen Stellen (Schreibweise, welcher Typ abgeleitet wird, welches Ergebnis, warum der Fehler entsteht, wie man ihn behebt). **Keine** „Zeile n:“-Listen und kein `code-num` mehr.
- Keine reinen Aufzählungen von Informationen. Listen nur für echte Aufzählungen (Lernziele, Entscheidungskriterien).

**Mehr Beispiele, steigend**
- Pro größerem Konzept mehrere kleine Beispiele: **Grundlagen** (nur das neue Konzept) → **Erweiterung** (was ändert sich?) → **Fehlerfall** (typische falsche Verwendung, warum sie scheitert, wie man sie behebt) → **Praxis** (realistischer Fall aus der Webentwicklung). Bei schwierigen Themen mehr.
- Jeder Codeblock führt höchstens **ein** neues Konzept ein und bekommt eine Erklärung. Lieber drei Blöcke mit 4 Zeilen als einer mit 15.
- Die Beispiel-Domäne (unten) bleibt; ein durchgehendes Beispiel ist erlaubt, aber kein Zwang. Keine starre Schablone: Jede Lektion darf anders aufgebaut sein, wenn das Thema es verlangt.

**Vergleiche**
- Ähnliche Konzepte direkt gegenüberstellen (z. B. any/unknown, type/interface, Union/Intersection, void/never, null/undefined, as/satisfies, Generic/Union, Partial/Pick/Omit, Annotation/Inferenz, Compile Time/Runtime): Tabelle, gegenübergestellter Code (`CodeCompare` für Schlecht/Gut, `pair-compare` für zwei Varianten), konkrete Einsatzfälle, Vor- und Nachteile, typische Missverständnisse und **warum** man sich in einer Situation für eine Variante entscheidet.

**Aufbau**
- Einstieg `## Kurz gesagt`: zwei, drei Sätze plus ein Mini-Beispiel, danach drei bis fünf Lernziele („Nach dieser Lektion kannst du …“).
- Danach Abschnitte nach **Themen** benannt (nicht „Schritt 3“), mit `###`-Unterabschnitten für die Beispiele. Fortgeschrittenes am Ende („Für Fortgeschrittene“) oder in `<Deeper>`.
- **Keine** `<Stufe>`-Trenner in TypeScript-Lektionen.
- Interaktive Demos, TsPlayground, `<Callout type="interview">`, Twoslash, Frontmatter (Übungen mit Hinweis, Lösung und Erklärung inkl. typischer Fehler; Interview; Quiz) bleiben. Neue Visualisierungen nur, wo sie das Verständnis wirklich verbessern.
- Fachlicher Umfang und fortgeschrittene Themen bleiben vollständig; die Sprache wird einfacher, nicht der Inhalt flacher. Keine Fülltexte, keine Wiederholungen.
- Prüffrage am Ende: „Kann ein Leser, der das Thema vorher nicht verstanden hat, danach erklären, wie es funktioniert, warum er es braucht und wie er es selbst einsetzt?“ Wenn nicht: Erklärung oder Beispiel ergänzen.

## Beispiele

Realistische Webentwicklung, über mehrere Lektionen wiederkehrend: Benutzerverwaltung (`User`, Rollen, Berechtigungen), Produkte, Warenkorb und Bestellungen, Suche, Filter und Sortierung, Formulare, Dashboard-Konfiguration, API-Kommunikation, Auth-Zustände, Fehlerbehandlung. Kein `Foo`/`Bar`, keine Tiere.

### Gemeinsame Beispiel-Domäne (verbindlich)

Eingeführt in Lektion 01 (`einfuehrung`). Bezeichner und String-Werte im Code sind **englisch**, Kommentare und Texte deutsch. Jede Lektion zeigt nur die Felder, die sie braucht, und ergänzt neue Felder passend.

```ts
interface User { id: number; fullName: string; email: string; role: 'admin' | 'customer' }
interface Product { id: number; name: string; price: number } // Preis in Cent (1299 = 12,99 €)
interface CartItem { productId: number; quantity: number }
interface Order { id: number; userId: number; items: CartItem[]; subtotal: number; shipping: number; status: OrderStatus }
type OrderStatus = 'open' | 'paid' | 'shipped' | 'cancelled';
```

## Echte Compilerergebnisse (Pflicht)

Keine erfundenen Typen, Fehlermeldungen oder Inferenzen. Alles, was der Compiler „sagt“, kommt vom Compiler.

### Twoslash in Codeblöcken

```` md
```ts twoslash
const rolle = 'admin';
//    ^?
const anzahl: number = '3';
// @errors: 2322
```
````

- `twoslash` im Meta: Der Block wird beim Build mit TypeScript geprüft. `// ^?` unter einem Bezeichner zeigt den abgeleiteten Typ als eigene Zeile, erwartete Fehler stehen als `// @errors: 2322` (Codes durch Leerzeichen getrennt) und erscheinen mit dem echten Meldungstext unter der Zeile. Pro Block zählt nur **eine** `// @errors:`-Zeile (alle Codes dort sammeln), und sie darf nicht eingerückt in einer Funktion stehen. Twoslash behandelt jede Datei als Modul; für globale Skripte `// @moduleDetection: auto`. Fehlercodes können zwischen 6.0 und 7.0 abweichen, je nach Fall (in structural-typing meldet 7.0 für eine fehlende Eigenschaft im Argument direkt TS2741, 6.0 TS2345 mit TS2741 als Detail; in intersection-types melden beide TS2345). Wenn der Code wichtig ist, jeden Fall mit tsc 7 prüfen und Abweichungen nennen.
- Ein **nicht angekündigter Fehler bricht den Build ab.** Genau das ist gewollt.
- Compileroptionen pro Block: `// @strictNullChecks: false`, `// @noUncheckedIndexedAccess`, `// @target: es2015` usw. Mehrere Dateien: `// @filename: user.ts`. Vorbereitender Code, der nicht angezeigt werden soll, steht vor `// ---cut---`.
- Ohne `twoslash` wird ein `ts`-Block normal angezeigt. Twoslash-Anweisungen darin werden entfernt, der Code wird aber trotzdem geprüft (siehe Prüfskript).
- Im Frontmatter (Interview, Übungen, Quiz): Code-Objekte bekommen `twoslash: true`, wenn Typen oder Fehler angezeigt werden sollen. **Im Quiz nie** `twoslash: true`, sonst verrät die Anzeige die Antwort. Die Anweisungen (`// @errors`) gehören trotzdem in den Code: Sie werden vor der Anzeige entfernt.
- Bewusst unvollständiger Code (Lücken in Übungen): `// @noErrors` (prüft nur die Syntax). Pseudocode, der gar nicht kompiliert: ```` ```ts nocheck ```` oder `lang: text`. Beides sparsam.
- Ausgabe in einer Zeile mit `^?` heißt „Typ: …“. Wenn du im Text über einen Typ sprichst, muss er zu dieser Ausgabe passen.

### Prüfskript

```bash
node scripts/check-twoslash.mjs typescript/<slug>
```

Prüft alle `ts`/`tsx`-Blöcke im MDX und alle Code-Objekte im Frontmatter mit TypeScript 6.0 (die bisherige JavaScript-API; 7.0 hatte keine, 7.1 bringt eine neue, andere API, die Twoslash nicht nutzt). Muss vor jedem Abschluss ohne Fehler durchlaufen. Es meldet auch angekündigte Fehler (`// @errors: …`), die gar nicht auftreten. In `.d.ts`-Blöcken prüft Twoslash Fehler nur mit `// @skipLibCheck: false`. Wo 6.0 und 7.0 sich unterscheiden können (Optionen, Standardwerte), zusätzlich mit `npx -p typescript@7.1.2 tsc` in einem eigenen Ordner prüfen und den Unterschied in der Lektion nennen.

### Live-Prüfung im Browser

`TsPlayground` (siehe `docs/TS-PLAYGROUND.md`) prüft Code auf Knopfdruck mit dem echten Compiler im Browser, editierbar, mit Fehlerliste, `^?`-Abfragen und JavaScript-Ausgabe. Gedacht für Stellen, an denen Ausprobieren das Verständnis klar verbessert (ein bis zwei pro Lektion, nicht überall). Der Compiler wird erst auf Klick geladen.

### Didaktische Simulationen

Visualisierungen, die zeigen, *wie* der Compiler vorgeht (Narrowing Schritt für Schritt, Auflösung eines Conditional Types, Generic-Inferenz), sind Modelle. Sie tragen den Hinweis „Modell: vereinfacht nachgebaut, die Ergebnisse sind mit dem Compiler geprüft“. Jedes Ergebnis, das ein Modell anzeigt, steht zusätzlich in einem Twoslash-Block oder ist im Prüfskript-Ordner mit `tsc` geprüft. Keine dekorativen Interaktionen.

## Übungen, Interview, Wissenstest (Frontmatter)

- **Übungen:** 3–4 pro Lektion mit `difficulty` (`Grundlagen`, `Fortgeschritten`, `Herausforderung`), verschiedenen Aufgabentypen (Typ ergänzen, Fehler beheben, Inferenz vorhersagen, refaktorieren, unsicheren Code typsicher machen, Utility Type selbst bauen). Am Handy ohne Tippen lösbar (Nachdenken, Vorhersagen, Lösung vergleichen). Jede hat `hint` und eine Musterlösung. `explanation` enthält: Schritte, warum diese Lösung, verwendete Konzepte, typische Fehler, Alternative (falls sinnvoll).
- **Interview:** 5–7 Fragen. `level`: `leicht` = Junior, `mittel` = Professional, `schwer` = Senior. Verschiedene `kind` (Definition, Vergleich, Codeanalyse, Vorhersage, Debugging, Architektur) inklusive einer Fangfrage. `short` ist im Gespräch wörtlich verwendbar, `detail` erklärt den Hintergrund, `pitfalls` die Missverständnisse, `followups` mögliche Rückfragen mit kurzer Antwortrichtung.
- **Wissenstest (quiz):** 6–8 Fragen, gemischt: Auswahl, Mehrfachauswahl (`answer` als Liste), Richtig oder falsch, `Typinferenz` (welchen Typ hat x?), `Compilerfehler` (welche Zeile meldet einen Fehler?), `Codeverständnis`. Keine reinen Definitionsfragen, keine offensichtlich falschen Optionen. Die Erklärung sagt, warum richtig und welches Missverständnis hinter den falschen Optionen steckt. Code im Quiz wird mit dem Prüfskript geprüft, aber ohne Twoslash-Anzeige.
- **Zusammenfassung:** `cheatsheet` (6–9 Merksätze, interviewrelevante mit „Interview:“) und `terms`.

## Pflichtinhalte je Lektion (Vorgabe, 17.12.2026)

Jede Lektion behandelt mindestens diese Punkte. Reihenfolge und Gewichtung richten sich nach `docs/DIDAKTIK.md`.

| Nr. | Slug | Pflichtinhalte |
|---|---|---|
| 01 | einfuehrung | Was ist TypeScript; warum entwickelt; JavaScript vs. TypeScript; statische und dynamische Typisierung; Vorteile und Grenzen; Structural Typing im Überblick |
| 02 | compiler-inferenz | TypeScript Compiler; Transpilierung; Compile-Time vs. Runtime; Type Erasure; Type Annotations; Type Inference; Contextual Typing; Type Widening |
| 03 | primitive-literal-types | string, number, boolean; bigint und symbol; Literal Types; Literal Inference; const vs. let; Enums und moderne Alternativen |
| 04 | besondere-typen | any; unknown; never; void; null und undefined; object vs. Object vs. {}; Unterschiede und Einsatzgebiete |
| 05 | arrays-tuples | Array-Typisierung; Array<T> vs. T[]; mehrdimensionale Arrays; Tuples; optionale Tuple-Elemente; Rest Elements; Readonly Arrays und Tuples |
| 06 | objekte-typisieren | Inline Object Types; verschachtelte Objekte; optionale Eigenschaften; Readonly Properties; Index Signatures; dynamische Property Keys |
| 07 | interfaces | Definition und Verwendung; Interface Extension; Mehrfachvererbung; Declaration Merging; Interfaces für Funktionen und Objekte |
| 08 | type-vs-interface | Type Aliases; Gemeinsamkeiten; Unterschiede; Erweiterbarkeit; Einschränkungen; Entscheidungshilfen |
| 09 | structural-typing | strukturelle Typkompatibilität; Duck Typing; Excess Property Checks; Objektliterale vs. Variablen; Typkompatibilität in der Praxis; Grenzen |
| 10 | union-types | Vereinigung mehrerer Typen; Literal Unions; gemeinsame Eigenschaften; Union Types als Parameter; Einschränkungen |
| 11 | intersection-types | Kombination mehrerer Typen; Objektkomposition; Intersection vs. Interface Extension; Konflikte zwischen Eigenschaften; Entstehung von never |
| 12 | discriminated-unions | diskriminierende Eigenschaften; Zustände modellieren; typsichere State Machines; Exhaustiveness Checking; assertNever; ungültige Zustände vermeiden |
| 13 | narrowing-grundlagen | Control Flow Analysis; typeof; instanceof; in-Operator; Equality Narrowing; Truthiness Narrowing; Early Returns |
| 14 | type-guards | eigene Type Guards; Type Predicates mit is; komplexe Objekte; Type Guards in Array-Methoden; fehlerhafte Type Guards |
| 15 | assertion-nullability | Assertion Functions mit asserts; strictNullChecks; Nullable Types; Optional Chaining; Nullish Coalescing; sicherer Umgang mit fehlenden Werten |
| 16 | funktionen-typisieren | Parameter; Rückgabewerte; optionale und Default Parameter; Rest Parameter; Function Type Expressions; Call Signatures |
| 17 | funktionen-fortgeschritten | Callbacks; Higher-Order Functions; Function Overloading; Implementation Signatures; this typisieren; Overloads vs. Union Types |
| 18 | async-funktionen | Promise<T>; async/await; asynchrone Rückgabewerte; Promise.all; Promise.allSettled; Fehlerbehandlung mit unknown |
| 19 | generics-einfuehrung | welches Problem; generische Funktionen; Type Parameters; Type Arguments; Generic Type Inference; Generics vs. any und unknown (Herleitung: nur string → weitere Typen → any → Verlust → Generics → <T> im Detail → Inferenz → Constraints → Anwendungsfall) |
| 20 | generische-typen | generische Type Aliases; generische Interfaces; generische Klassen; mehrere Type Parameters; Default Type Parameters |
| 21 | generic-constraints | extends; Generics mit keyof; Abhängigkeiten zwischen Type Parameters; Zugriff auf generische Eigenschaften; typisierte Hilfsfunktionen |
| 22 | generics-praxis | generische API Responses; wiederverwendbare Datenstrukturen; generische Filter- und Sortierfunktionen; generische Services; sinnvolle Abstraktionen; typische Fehler und Overengineering |
| 23 | keyof-typeof | keyof; typeof auf Typebene; typeof zur Laufzeit; Typen aus Objekten ableiten; keyof typeof; dynamische Property Keys |
| 24 | indexed-access | Property Types; T[K]; verschachtelte Typen; Array-Elementtypen; mit Generics; vorhandene Typinformationen wiederverwenden |
| 25 | utility-objekte | Partial; Required; Readonly; Pick; Omit; Record; Kombinationen |
| 26 | utility-unions | Exclude; Extract; NonNullable; Unions filtern und transformieren; Pick/Omit vs. Exclude/Extract |
| 27 | utility-funktionen | ReturnType; Parameters; ConstructorParameters; InstanceType; Awaited; ThisParameterType; OmitThisParameter; Anwendungsfälle |
| 28 | type-assertions | as; Non-Null Assertion; Double Assertions; Assertion vs. Annotation; Risiken; sichere Alternativen; Assertion vs. echte Konvertierung |
| 29 | as-const-satisfies | Const Assertions; Literal Preservation; Readonly Inference; satisfies; as vs. satisfies vs. Annotation; typsichere Konfigurationsobjekte |
| 30 | runtime-safety | Grenzen des Typsystems; fehlende Runtime-Typinformationen; externe Daten; Validierung unbekannter Daten; Runtime Type Checking; Einführung Schema Validation mit Zod |
| 31 | mapped-types | Funktionsweise; in auf Typebene; Mapping über keyof; Modifizierer hinzufügen/entfernen; Key Remapping; eigene Utility Types |
| 32 | conditional-types | bedingte Typen; extends auf Typebene; infer; distributive Conditional Types; Distribution vermeiden; eigenes ReturnType und Extract |
| 33 | template-literal-recursive | Template Literal Types; dynamische String-Typen; Intrinsic String Manipulation Types; Recursive Types; DeepPartial; DeepReadonly; Variadic Tuple Types; Grenzen |
| 34 | varianz | Assignability; Kovarianz; Kontravarianz; Invarianz; Bivarianz; Funktionskompatibilität; strictFunctionTypes; praktische Konsequenzen |
| 35 | klassen | Klassen und Konstruktoren; Properties und Methoden; public/private/protected; JavaScript Private Fields; readonly; Parameter Properties; Getter/Setter; static |
| 36 | vererbung-abstraktion | extends; implements; abstrakte Klassen; Interfaces vs. abstrakte Klassen; Method Overriding; override; Polymorphismus; Komposition vs. Vererbung |
| 37 | decorators | Funktionsweise; Klassen-, Methoden-, Property- und Accessor-Decorators; Decorator Factories; moderne vs. Legacy Decorators; Unterschiede zur experimentellen Implementierung; Einsatzgebiete und Grenzen |
| 38 | module-imports | ES Modules; CommonJS im Überblick; Named und Default Exports; import type/export type; Module Resolution; Path Aliases; Barrel Files und Nachteile; Circular Dependencies |
| 39 | declaration-files | .d.ts; Ambient Declarations; declare; @types-Pakete; globale Typdefinitionen; Module Augmentation; externe JS-Bibliotheken typisieren |
| 40 | tsconfig | Aufbau; target; module; moduleResolution; lib; rootDir/outDir; include/exclude; paths; extends; noEmit; Source Maps |
| 41 | strict-optionen | strict; strictNullChecks; noImplicitAny; strictFunctionTypes; strictPropertyInitialization; useUnknownInCatchVariables; noUncheckedIndexedAccess; exactOptionalPropertyTypes; noImplicitOverride; empfohlene Konfigurationen |
| 42 | dom-events | HTMLElement und spezialisierte Elemente; querySelector; getElementById; Event/MouseEvent/KeyboardEvent; target vs. currentTarget; Nullability; sichere DOM-Zugriffe |
| 43 | formulare-datenmodelle | Formularwerte typisieren; FormData; Validierung; DTOs; Domain Models; Create- und Update-Modelle; Modelle transformieren |
| 44 | api-kommunikation | Fetch API; Request/Response typisieren; generische API Clients; Fehlerbehandlung; Runtime Validation; Result Types; Pagination; unvollständige Daten |
| 45 | state-management | Application State modellieren; Loading/Success/Error; Discriminated Unions; typisierte Actions; Reducer; Immutable Updates; unmögliche Zustände vermeiden |
| 46 | best-practices | Inferenz vs. explizit; any vermeiden; unnötige Assertions vermeiden; sinnvolle Abstraktionen; wiederverwendbare Typen; Organisation von Types; Lesbarkeit; kein Overengineering; Migration von JS zu TS |
| 47 | fehler-debugging | häufige Compilerfehler; Fehlermeldungen lesen; „is not assignable“; „possibly undefined“; „does not exist“; „excessively deep“; fehlerhafte Generics; @ts-ignore vs. @ts-expect-error; komplexe Typen debuggen |
| 48 | interviewvorbereitung | Junior-, Professional-, Senior-Fragen; Verständnisfragen; Codeanalyse; Fehlersuche; Refactoring; eigene Utility Types; Coding Challenges; ausführlicher Abschlusstest |
