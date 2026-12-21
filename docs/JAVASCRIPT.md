# JavaScript-Kurs: Regeln für Lektionen

Gilt zusätzlich zu `docs/LEKTIONEN-SCHREIBEN.md` (Frontmatter, YAML, MDX). Wo `docs/DIDAKTIK.md` widerspricht, gilt dieses Dokument (keine `<Stufe>`-Trenner, siehe unten).
Kursplan: `src/data/curriculum/javascript.ts` (16 Kategorien, 48 Lektionen). Vorgabe des Nutzers vom 19.12.2026.

## Zielgruppe und Rahmen

- Webentwickler mit ersten oder mehreren Jahren Erfahrung. Sie wollen JavaScript **wirklich verstehen**, interne Abläufe nachvollziehen, Code lesen, Fehler selbst finden, Entscheidungen begründen und Interviewfragen beantworten.
- Codebeispiele nur in **JavaScript**. TypeScript, Angular und React haben eigene Themen; dorthin darf verlinkt werden.
- Lernpfad und Nachschlagewerk zugleich: Jede Lektion ist einzeln verständlich. Begriffe aus früheren Lektionen kurz wiederholen (ein Satz) und verlinken.
- Grundlage ist der aktuelle Sprachstandard (ECMAScript 2026) und aktuelle Browser. Neuere Features (z. B. `Object.groupBy`, `toSorted`, `Promise.withResolvers`, `Set`-Methoden) bekommen „seit ES20xx“ mit Quelle (MDN-Kompatibilitätstabelle oder Spezifikation).
- **Wichtigste Regel:** Setze nie voraus, dass der Leser ein Konzept verstanden hat, nur weil du es einmal definiert und an einem Beispiel gezeigt hast. Ziel ist nachhaltiges Verständnis.

## Erklärstil

Vorbild sind die TypeScript-Lektionen im Erklärstil (`src/content/lessons/typescript/generics-einfuehrung.mdx`) und das Beispiel des Nutzers unten. Die Lektion soll sich anfühlen, als würde ein erfahrener Senior-Entwickler einem Kollegen etwas erklären, der es bisher nicht ganz verstanden hat.

**Sprache**
- Kurze Sätze, keine Verschachtelung, „du“. Nicht kindlich, keine übertriebenen Metaphern, nicht akademisch.
- Englische Fachbegriffe bleiben (Scope, Closure, Call Stack, Event Loop …) und werden beim **ersten** Auftreten in einfachen Worten erklärt.
- Keine Gedankenschritte überspringen, auch scheinbar selbstverständliche nicht. Eine Lektion darf lang sein, wenn das dem Verständnis dient. Keine Fülltexte und keine Wiederholungen ohne neuen Gedanken.

**Vom Problem zur Definition, nicht umgekehrt.** Nicht: „Eine Closure ist eine Funktion in Kombination mit Referenzen auf ihren umgebenden lexikalischen Kontext.“ Sondern mit einer Frage und einem Beispiel anfangen (Vorgabe des Nutzers):

> Was passiert eigentlich mit einer Variable, nachdem eine Funktion vollständig ausgeführt wurde? Schauen wir uns zunächst ein einfaches Beispiel an.

```js
function createCounter() {
  let count = 0;
  count++;
  return count;
}

console.log(createCounter()); // 1
console.log(createCounter()); // 1
```

> Bei jedem Aufruf entsteht eine neue Variable `count` mit dem Wert 0. … Aber was machen wir, wenn wir den Zählerstand behalten möchten, ohne eine globale Variable zu verwenden?

Danach die Lösung (Funktion gibt eine Funktion zurück, Ausgabe 1, 2, 3), dann erst der Begriff. Danach Schritt für Schritt: wann `count` entsteht, was `createCounter` zurückgibt, was in `counter` steht, warum `count` erreichbar bleibt, warum sich der Wert ändert, was ein zweiter Counter macht, wann der Speicher frei wird, wo man das in echten Anwendungen nutzt. **Diesen Stil in allen Lektionen.**

**Länge (Wunsch des Nutzers, 21.12.2026, gilt ab Runde 5):** Die Lektionen sollen verständlich bleiben, aber **nur relevante Informationen** enthalten. Ziel: **höchstens etwa 3.000 Wörter** im MDX-Text (Code mitgezählt, Frontmatter nicht). Rein kommt, was man zum Verstehen, für die Praxis oder im Interview braucht. Raus: Randfälle ohne Praxisbezug, Spec-Details, Wiederholungen, Zusammenfassungen am Abschnittsende, zweite Beispiele für dieselbe Aussage. Im Zweifel streichen oder in ein kurzes `<Deeper>`.

**Beispiele pro Konzept: in der Regel zwei, höchstens drei** (vorher fünf):
1. ein Einstiegsbeispiel, das das Konzept zeigt (darf die Erweiterung gleich enthalten)
2. der typische Fehler mit Korrektur (ein Block mit Fehler, ein kurzer mit Lösung, oder beides in einem)
3. optional ein realistischer Anwendungsfall, wenn er etwas Neues zeigt

Kleine Konzepte (eine Methode, ein Flag) brauchen kein eigenes `###`: lieber eine Tabelle oder ein Block mit mehreren Zeilen und Kommentaren.

**Jeder Codeblock wird erklärt**, davor ein, zwei Sätze (was wir vorhaben), danach im Fließtext: was der Code macht, in welcher Reihenfolge er läuft, was mit den Variablen passiert, was zurückgegeben und **was in der Konsole ausgegeben** wird und **warum genau dieses Ergebnis** entsteht. Wo es hilft: „Was passiert, wenn wir … ändern?“. Lieber drei Blöcke mit vier Zeilen als einer mit fünfzehn. Höchstens **ein** neues Konzept pro Block. Keine „Zeile n:“-Listen, kein `code-num`.

**Aufbau**
- `## Kurz gesagt`: zwei, drei Sätze plus ein Mini-Beispiel, danach 3–5 Lernziele („Nach dieser Lektion kannst du …“).
- Abschnitte nach **Themen** benannt (nicht „Schritt 3“), `###` für die Beispiele. **Keine** `<Stufe>`.
- Jede Lektion beantwortet: Warum gibt es das? Wie funktioniert es intern? Wie nutze ich es? Wann nicht? Typische Fehler. Wie erkläre ich es im Interview?
- `## Typische Fehler`, `## Für Fortgeschrittene` (oder `<Deeper>` für Randnotizen), `## Wie es weitergeht` (zwei, drei Links).
- Interviewrelevante Stellen dezent markieren: `<Callout type="interview">` mit ein, zwei Sätzen, wie man es im Gespräch sagt (1–3 pro Lektion).
- Prüffragen am Ende (Vorgabe Abschnitt 13): Wird erklärt, warum es das Konzept gibt und wie es funktioniert? Genug Beispiele, jedes erklärt? Interne Abläufe nachvollziehbar? Typische Fehler? Praxisbezug? Kann der Leser es danach selbst anwenden und im Interview erklären? Übungen mit Lösungen? Am Handy nutzbar? Wenn nicht: überarbeiten.

**Vergleiche** (Tabelle mit gefüllter erster Kopfzelle, gegenübergestellter Code in `<div className="pair-compare">` oder `CodeCompare` für Schlecht/Gut, konkrete Entscheidungshilfe „Nimm … wenn …“). Pflichtvergleiche und ihre Lektion:

| Vergleich | Lektion |
|---|---|
| var / let / const; null / undefined | variablen-datentypen |
| \|\| / ?? | operatoren-kontrollstrukturen (Einführung), truthy-falsy (Vertiefung) |
| == / ===; Object.is / === | equality-vergleiche |
| Primitive / Referenz; Mutation / Neuzuweisung | values-references |
| Shallow / Deep Copy | mutability |
| Scope / Execution Context | execution-context-call-stack |
| Function Declaration / Expression | funktionen (hoisting-tdz für das Hoisting) |
| Arrow / reguläre Funktion | arrow-functions-this |
| call / apply / bind | call-apply-bind |
| map / forEach | map-filter-reduce |
| slice / splice | arrays-grundlagen |
| Map / Object; Set / Array | map-set |
| Promise / async-await | async-await |
| Tasks / Microtasks | event-loop |
| Promise.all / allSettled (und race, any) | promises |
| Debounce / Throttle | async-praxis |
| Bubbling / Capturing; target / currentTarget | event-propagation (target/currentTarget eingeführt in event-handling) |
| localStorage / sessionStorage / Cookies | browser-storage |
| for…in / for…of | iterators-generators |

## Beispiel-Domäne

Realistische Webentwicklung, wiederkehrend: ein kleiner Online-Shop mit Benutzern, Produkten, Warenkorb und Bestellungen, dazu Formulare, Suche und Filter, API-Aufrufe, Einstellungen. Kein `foo`/`bar`, keine Tiere. Bezeichner und String-Werte **englisch**, Kommentare und Text deutsch. Jede Lektion nimmt nur die Felder, die sie braucht.

```js
const user = { id: 1, name: 'Ada', email: 'ada@example.com', role: 'customer' };
const product = { id: 7, name: 'Keyboard', price: 4999 }; // Preis in Cent
const cart = { items: [{ productId: 7, quantity: 2 }] };
const order = { id: 101, userId: 1, items: cart.items, status: 'open' }; // 'open' | 'paid' | 'shipped' | 'cancelled'
```

Für Zähler, Timer und kleine Mechanik-Beispiele sind neutrale Namen erlaubt (`count`, `createCounter`, `log`), wenn die Domäne nur ablenken würde.

## Echte Ausgaben (Pflicht)

Keine erfundenen Ausgaben, Fehlermeldungen oder Reihenfolgen. Was in der Lektion als Ausgabe steht, hat das Prüfskript mit echtem JavaScript erzeugt.

### Ausführbare Codeblöcke

```` md
```js run
const prices = [4999, 1299];
console.log(prices.length); // 2
for (const p of prices) console.log(p / 100); // 49.99, 12.99
```
````

- `js run` = klassisches Skript (wie `<script>` im Browser, nicht strict), `js run module` = ES-Modul (strict, `this` ist `undefined` auf oberster Ebene, `import`/`export` und Top-Level-`await` erlaubt). Hängt das Ergebnis davon ab, sagt der Text das.
- **Ausgabe als Kommentar hinter der `console.log`-Zeile.** Nur die Ausgabe, kein Zusatztext („// 2“, nicht „// gibt 2 aus“). Läuft die Zeile mehrmals, mit „, “ getrennt. Erklärungen gehören in den Text oder in eine eigene Kommentarzeile darüber.
- Für Reihenfolgen (Event Loop, Promises) stattdessen am Ende des Blocks ein Abschnitt `// Ausgabe:` und darunter jede Zeile als `// …`. Dann vergleicht das Skript die komplette Ausgabe.
- Ungefangene Fehler stehen als Kommentar hinter der Zeile, die wirft, und beginnen mit „Uncaught“: `user.name; // Uncaught TypeError: Cannot read properties of undefined (reading 'name')`. Der Anfang der Meldung genügt. Der Text muss der Meldung von V8 (Chrome, Node.js) entsprechen; andere Engines formulieren anders. Das im Text sagen, wo es wichtig ist. Steht der Fehler-Kommentar hinter einer `console.log`-Zeile, liest das Prüfskript ihn als erwartete Ausgabe. Werfende Zeilen deshalb ohne `console.log` schreiben, zum Beispiel `const name = user.name; // Uncaught …`.
- Verglichen wird ohne Leerzeichen und mit `'` statt `"`. Node.js und Chrome schreiben Objekte etwas unterschiedlich (`{ a: 1 }` gegenüber `{a: 1}`), beides wird erkannt. **Funktionen und Error-Objekte nicht direkt loggen** (Node: `[Function: f]`, Chrome: `ƒ f() {}`). Stattdessen `typeof fn`, `err.name`, `err.message`.
- Alles, was **nicht** in Node.js läuft (DOM, `window`, `localStorage`, `fetch` auf echte Server, `requestAnimationFrame`, Events), bekommt **kein** `run`. Die Syntax wird trotzdem geprüft. Die beschriebene Ausgabe stammt dann aus dem Wissen über die Browser-APIs (MDN) und wird im Text als „im Browser“ gekennzeichnet. Wo möglich, die Logik in eine reine Funktion auslagern, die mit `run` geprüft wird.
- Bewusst falscher Code ohne Ausführung (Lücken in Übungen, Pseudocode, absichtlicher Syntaxfehler): ```` ```js nocheck ````. Sparsam.
- Frontmatter (Übungen, Interview, Quiz): Code-Objekte mit `lang: js` bekommen `run: true` oder `run: module`, wenn sie Ausgaben behaupten. Die Regeln oben gelten genauso. Im Quiz steht die Ausgabe **nicht** im Code (sonst verrät sie die Antwort); dort kein `run`, aber die richtige Antwort selbst mit `node` in deinem Scratchpad prüfen.

### Prüfskript

```bash
node scripts/check-js.mjs javascript/<slug>
```

Prüft die Syntax aller `js`-Blöcke (MDX und Frontmatter), führt `run`-Blöcke in einem eigenen Node-Prozess aus und vergleicht die Ausgabe mit den Kommentaren. Prüft außerdem die Schrittfolgen in `src/components/react/demos/javascript/<slug>.steps.ts` und `<slug>-*.steps.ts`. Muss ohne Fehler durchlaufen. `npm run check:js` prüft alles.

## Visualisierungen

### CodeStepper (Schritt für Schritt)

`src/components/react/code-stepper/CodeStepper.tsx` führt einen Codeabschnitt Schritt für Schritt vor: Zurück, Weiter, Abspielen/Pause, Zurücksetzen, Tempo (½×, 1×, 2×), Pfeiltasten, aktuelle Zeile hervorgehoben, Erklärung pro Schritt (vorgelesen über eine Live-Region). Panels je nach Daten: **Call Stack**, **Scopes** (mit Scope Chain), **Speicher** (Variablen und Objekte, Referenzen als farbige Marken, unerreichbare Objekte ausgegraut), **Warteschlangen** (Web APIs, Task Queue, Microtask Queue …), **Tabelle** (z. B. Iterationen von `reduce`), **Prototype Chain**, **Konsole**.

Die Schritte stehen als **reine Daten** in `src/components/react/demos/javascript/<slug>.steps.ts` (Format und Kommentare: `src/components/react/code-stepper/types.ts`, Vorbild: `closures.steps.ts`). In MDX:

```mdx
import { CodeStepper } from '@/components/react/code-stepper/CodeStepper';
import { counterClosure } from '@/components/react/demos/javascript/closures.steps';

<div className="not-prose demo-island" data-pagefind-ignore>
  <CodeStepper script={counterClosure} />
</div>
```

Regeln:
- Die Konsolenzeilen aller Schritte (`log`) müssen **genau** der echten Ausgabe des Codes entsprechen; das Prüfskript führt den Code aus. Code, der nur im Browser läuft: `run: 'none'` (dann nur Syntaxprüfung) und das im `note` sagen.
- Jeder Zustand, den ein Schritt zeigt, muss fachlich stimmen (Spezifikation, MDN). Vereinfachungen sind erlaubt, wenn `note` sie benennt. `note` ist bei jedem Stepper Pflicht und erklärt in ein, zwei Sätzen, was vereinfacht ist (angezeigt als zuklappbares „Vereinfachtes Modell“).
- **Höhe ≤ 640 px bei 375 px Breite in jedem Schritt.** Erfahrungswerte aus dem Closure-Beispiel: Code ≤ 12 Zeilen (das Fenster zeigt ~7 und scrollt mit), Erklärung ≤ 130 Zeichen, höchstens drei Scopes oder vier Objekte gleichzeitig, Call Stack plus ein weiteres Panel. Was nicht gebraucht wird, weglassen (z. B. leere Scopes). Leere Panels sind trotzdem sinnvoll, wenn sie zeigen, dass etwas leer ist (Queue leer).
- 6–14 Schritte. Der erste Schritt sagt, worauf der Leser achten soll. Der letzte fasst das Ergebnis zusammen.
- Werte so schreiben, wie die Konsole sie zeigt (`'Ada'`, `42`, `undefined`, `[1, 2]`); Funktionen als `ƒ`. Referenzen auf Objekte als `'@id'`. Markierungen: `new`, `changed`, `tdz`, `uninitialized`, `gone`.

### Eigene Demos

Für alles, was kein Code-Durchlauf ist (Werte-Vergleicher, DOM-Baum mit Event-Phasen, Speicher-Vergleiche, Debounce/Throttle-Zeitleiste …), eigene kleine React-Demos in `src/components/react/demos/javascript/<Name>Playgrounds.tsx` mit den Bausteinen aus `src/components/playground/` (Rahmen `Playground`, `Slider`, `Select`, `Segmented`, `Toggle`). Eine Kernaussage, 1–3 Bedienelemente, Code + Zustand + Ergebnis. Höhe ≤ 640 px bei 375 px, keine horizontale Überbreite, Tastatur, Labels, Live-Region für wechselnde Ergebnisse, hell/dunkel, `prefers-reduced-motion`.

**Sicherheit:** Eingaben der Besucher werden **nie** ausgeführt (kein `eval`, kein `new Function`, kein `innerHTML` mit Eingaben). Demos rechnen Ergebnisse mit fest eingebautem Code aus vorgegebenen Optionen. Kein Zugriff auf `localStorage`, Cookies oder Daten der Seite; Storage-Demos simulieren den Speicher im React-State. Keine externen URLs.

Jede angezeigte Ausgabe einer Demo muss mit echtem JavaScript geprüft sein (Ergebnis per Code berechnet, nicht hart verdrahtet, oder im Scratchpad mit `node` nachgeprüft).

## Übungen, Interview, Wissenstest (Frontmatter)

- **Übungen:** 3 pro Lektion (je eine pro Stufe) mit `difficulty` `Einfach`, `Mittel` oder `Anspruchsvoll` (mindestens je eine). Formate abwechseln: Konsolenausgabe vorhersagen, Code vervollständigen, Fehler finden, Fehler beheben, Funktion implementieren, refaktorieren, Ausführungsreihenfolge bestimmen, Speicherzustand nachvollziehen, Lösungen vergleichen, Praxisproblem. Am Handy **ohne Tippen** lösbar (vorhersagen, nachdenken, Lösung vergleichen). Felder: `task`, optional `start` (Code), `goal`, `hint` (wird separat aufgeklappt), `solution` (vollständiger Code, mit `run`, Ausgabe als Kommentar), `explanation`. Die `explanation` enthält: erwartete Ausgabe, Schritte, warum dieser Weg, die wichtigen Zeilen, typische Fehler und, wo sinnvoll, eine Alternative.
- **Interview:** 4–5 Fragen, `level` `Junior`, `Professional` oder `Senior` (alle drei vertreten). `kind` abwechseln (Definition, Vergleich, Zusammenhang, Codeanalyse, Vorhersage, Debugging, Architektur), eine Fangfrage dabei. Bevorzugt Fragen, bei denen man Verständnis erklären muss („Warum kann ich ein const-Objekt verändern?“). `short` ist im Gespräch wörtlich verwendbar, `detail` erklärt ausführlich, `example` zeigt Code (mit `run`), `pitfalls` nennt Missverständnisse, `followups` Rückfragen mit kurzer Antwortrichtung.
- **Wissenstest (quiz):** 5–6 Fragen, gemischt: Auswahl, Mehrfachauswahl (`answer` als Liste, `kind: Mehrfachauswahl`), `Richtig oder falsch`, `Codeverständnis`, `Vorhersage` (Konsolenausgabe), `Reihenfolge`, `Fehlersuche`. Keine reinen Definitionsfragen, keine offensichtlich falschen Optionen. Die Erklärung sagt, warum die Antwort richtig ist und welches Missverständnis hinter den falschen Optionen steckt.
- **Zusammenfassung:** `cheatsheet` (5–7 Merksätze, interviewrelevante mit „Interview:“) und `terms`. Keine `notes` (Karteikarten kommen später).

## Fachliche Qualität

Quellen: MDN Web Docs und die ECMAScript-Spezifikation (tc39.es/ecma262), für Browser-APIs die WHATWG-/W3C-Standards (HTML, DOM, Fetch). Keine erfundenen Fakten, Messwerte, Statistiken oder Quellen. Diese häufig falsch erklärten Punkte **richtig** darstellen:

- JavaScript übergibt immer **Werte**. Bei Objekten ist der Wert eine Referenz; kopiert wird die Referenz (oft „Call by Sharing“ genannt). Kein klassisches Call by Reference: Eine Neuzuweisung des Parameters ändert die Variable des Aufrufers nicht.
- `const` verhindert die **Neuzuweisung** der Variable, nicht die Veränderung des Objekts.
- Hoisting **verschiebt keinen Code**. Beim Anlegen des Scopes werden die Bindungen erzeugt; `var` wird mit `undefined` initialisiert, `let`/`const`/`class` bleiben bis zur Deklarationszeile uninitialisiert (Temporal Dead Zone), Function Declarations sind sofort mit der Funktion belegt.
- Stack und Heap sind ein **vereinfachtes Erklärungsmodell**; die Spezifikation kennt sie nicht, Engines dürfen Werte ablegen, wie sie wollen.
- Closures behalten Zugriff auf ihre **lexikalische Umgebung** (die Bindungen, nicht eine Kopie der Werte).
- Arrow Functions haben **kein eigenes** `this` (auch kein eigenes `arguments`, `super`, `new.target`) und können nicht mit `new` aufgerufen werden.
- Promises erzeugen **keine Threads**. Asynchron heißt: später auf demselben Thread.
- `setTimeout` garantiert **keinen exakten** Zeitpunkt, nur eine Mindestwartezeit (Browser drosseln verschachtelte Timer und Hintergrund-Tabs).
- Browser-APIs (DOM, `setTimeout`, `fetch`, Storage) gehören **nicht** zu ECMAScript, sondern zur Host-Umgebung. Node.js hat teils gleichnamige, teils andere APIs.
- `Object.freeze()` wirkt **oberflächlich** (verschachtelte Objekte bleiben veränderbar).
- Spread (`{ ...obj }`, `[...arr]`) und `Object.assign` erzeugen **flache** Kopien.
- `typeof null === 'object'` ist ein historischer Fehler, der aus Kompatibilitätsgründen bleibt.
- Die Event-Loop-Darstellung folgt dem HTML-Standard (Tasks, Microtasks, Rendering-Gelegenheit); Node.js hat eigene Phasen. Bei Reihenfolge-Beispielen sagen, ob Browser oder Node gemeint ist, wenn es einen Unterschied macht.

Unterschiede zwischen Browser, Node.js, Skript, Modul und Strict Mode nennen, wenn sie das Ergebnis ändern (z. B. `this` auf oberster Ebene, `var` als Eigenschaft von `globalThis`, Fehler bei Zuweisung an nicht deklarierte Variablen).

## Pflichtinhalte je Lektion (Vorgabe, 19.12.2026)

Jede Lektion behandelt mindestens diese Punkte.

| Nr. | Slug | Pflichtinhalte |
|---|---|---|
| 01 | wie-javascript-funktioniert | Was ist JavaScript; ECMAScript; JavaScript Engines; Browser und Node.js; Parsing und Ausführung; Interpreter und JIT Compilation; Single Threaded JavaScript; JavaScript Runtime; Strict Mode |
| 02 | variablen-datentypen | var, let und const; primitive Datentypen; Objekte und Referenzen; dynamische Typisierung; typeof; undefined und null; Symbol und BigInt; Besonderheiten von NaN und typeof null |
| 03 | operatoren-kontrollstrukturen | arithmetische Operatoren; Vergleichsoperatoren; logische Operatoren; Short-Circuit Evaluation; Ternary Operator; Optional Chaining; Nullish Coalescing; if, else und switch; Schleifen; break und continue |
| 04 | type-coercion | explizite Typumwandlung; implizite Typumwandlung; String, Number und Boolean; Typumwandlung bei Operatoren; Objekt-zu-Primitiv-Konvertierung; typische Fehler und Überraschungen |
| 05 | equality-vergleiche | == vs. ===; != vs. !==; Object.is(); SameValueZero; Vergleich von Objekten und Arrays; NaN und negative Null; Referenzgleichheit |
| 06 | truthy-falsy | alle Falsy Values; Truthy Values; Boolean Conversion; logische Operatoren als Rückgabewerte; \|\| vs. ??; &&-Verknüpfungen; typische Fehler bei Bedingungen |
| 07 | values-references | primitive Werte; Objektreferenzen; Wertzuweisungen; Call by Value; Call by Sharing; Parameterübergabe; Mutation vs. Neuzuweisung; warum JavaScript kein klassisches Call by Reference verwendet |
| 08 | mutability | veränderbare und unveränderbare Werte; Mutation von Objekten und Arrays; const bei Objekten; Spread Operator; Object.assign(); Shallow Copy; Deep Copy; structuredClone(); Grenzen JSON-basierter Kopien; Object.freeze(); Object.seal() |
| 09 | garbage-collection | Stack und Heap als vereinfachtes Modell; Speicherallokation; Lebensdauer von Variablen; Erreichbarkeit von Objekten; Garbage Collection; Mark-and-Sweep; Memory Leaks; WeakMap und WeakSet; Speicherprobleme durch Event Listener und Closures |
| 10 | scope-lexical-environment | Global Scope; Function Scope; Block Scope; Module Scope; Lexical Scope; Scope Chain; Variable Shadowing; Lexical Environment |
| 11 | hoisting-tdz | Hoisting bei var; Hoisting bei let und const; Function Declarations; Function Expressions; Temporal Dead Zone; Deklaration und Initialisierung; typische Interviewaufgaben |
| 12 | execution-context-call-stack | Global Execution Context; Function Execution Context; Erstellung und Ausführung; Environment Records; Call Stack; verschachtelte Funktionsaufrufe; Rekursion; Stack Overflow |
| 13 | funktionen | Function Declaration; Function Expression; Arrow Functions; anonyme Funktionen; Parameter und Argumente; Default Parameter; Rest Parameter; Rückgabewerte; First-Class Functions; IIFE |
| 14 | callbacks-higher-order | Funktionen als Parameter; Funktionen als Rückgabewerte; Callback Functions; synchrone und asynchrone Callbacks; Higher-Order Functions; Currying; Partial Application; Funktionskomposition |
| 15 | closures | Was ist eine Closure; Zusammenhang mit Lexical Scope; Zugriff auf äußere Variablen; Lebensdauer von Variablen; Closures in Schleifen; private Zustände; Factory Functions; Memoization; Closures in Event Listenern; typische Fehler und Speicherprobleme (Einstieg mit dem createCounter-Beispiel oben, Stepper `closures.steps.ts` vorhanden) |
| 16 | this-keyword | Bedeutung von this; Unterschied zwischen Scope und this; globaler Kontext; Funktionsaufrufe; Methodenaufrufe; this im Strict Mode; this in Klassen; Verlust des Funktionskontexts |
| 17 | arrow-functions-this | reguläre Funktionen vs. Arrow Functions; lexikalisches this; Arrow Functions als Methoden; Arrow Functions in Callbacks; arguments-Objekt; Grenzen von Arrow Functions |
| 18 | call-apply-bind | explizite Bindung von this; Function.prototype.call(); apply(); bind(); Übergabe von Argumenten; Function Borrowing; praktische Anwendungsfälle; typische Interviewfragen |
| 19 | objekte-properties | Objektliterale; Dot und Bracket Notation; Computed Property Names; Object Destructuring; Object.keys(), values() und entries(); Object.fromEntries(); Object.hasOwn(); Getter und Setter; Property Descriptors; enumerable, writable und configurable |
| 20 | prototypen-vererbung | prototypbasierte Vererbung; [[Prototype]]; prototype vs. \_\_proto\_\_; Prototype Chain; Object.getPrototypeOf(); Object.create(); Constructor Functions; new-Operator; instanceof; Property Lookup |
| 21 | klassen-oop | Klassen und Konstruktoren; Methoden und Properties; Private Fields; statische Methoden; extends und super; Vererbung; Kapselung; Polymorphismus; Komposition; Zusammenhang zwischen Klassen und Prototypen |
| 22 | arrays-grundlagen | Arrays erstellen und verändern; push, pop, shift und unshift; slice vs. splice; concat und join; includes und indexOf; find und findIndex; some und every; Array.isArray(); Array.from(); Array Destructuring |
| 23 | map-filter-reduce | Funktionsweise der Methoden; Callback-Parameter; Transformation; Filtern; Aggregation; Initialwerte bei reduce; Method Chaining; map vs. forEach; praktische Datenverarbeitung |
| 24 | funktionale-programmierung | Pure Functions; Side Effects; Immutability; deklarativ vs. imperativ; Funktionskomposition; sort und toSorted; reverse und toReversed; toSpliced und with; flat und flatMap; verschachtelte Datenstrukturen |
| 25 | map-set | Map; Set; WeakMap; WeakSet; Map vs. Object; Set vs. Array; Duplikate entfernen; Schlüssel und Referenzen; praktische Anwendungsfälle |
| 26 | strings-numbers | wichtige String-Methoden; Template Literals; Unicode-Grundlagen; String-Immutability; Number und Math; Floating Point Precision; warum 0.1 + 0.2 problematisch ist; Rundungsfehler; parseInt und parseFloat; Number.isNaN(); Intl.NumberFormat |
| 27 | date-intl-regex | Date-Objekte; Timestamps; UTC und lokale Zeit; Zeitzonen; Datumsformatierung; Intl.DateTimeFormat; Grundlagen regulärer Ausdrücke; Character Classes; Quantifiers; Capturing Groups; test(), match() und replace() |
| 28 | sync-async | synchron vs. asynchron; Blocking und Non-Blocking; JavaScript Engine; Browser APIs; Call Stack; Timer; setTimeout und setInterval; Callback Hell; Nebenläufigkeit und Parallelität |
| 29 | event-loop | Funktionsweise des Event Loops; Tasks und Task Queues; Microtasks; Microtask Queue; Reihenfolge der Ausführung; setTimeout vs. Promise; queueMicrotask(); Rendering-Zeitpunkte; requestAnimationFrame; Microtask Starvation; komplexe Interviewaufgaben |
| 30 | promises | Aufbau eines Promise; pending, fulfilled und rejected; resolve und reject; then, catch und finally; Promise Chaining; Fehlerweitergabe; Promise.all(); allSettled(); race(); any(); eigene Promises erstellen |
| 31 | async-await | Funktionsweise von async; Funktionsweise von await; Zusammenhang mit Promises; Ausführungsreihenfolge; sequentielle und nebenläufige Ausführung; async in Schleifen; Probleme mit async und forEach; Fehlerbehandlung |
| 32 | fetch-http | HTTP-Grundlagen; Request und Response; GET, POST, PUT, PATCH und DELETE; Header und Body; JSON; HTTP-Statuscodes; response.ok; Fehlerbehandlung; CORS-Grundlagen; AbortController |
| 33 | async-praxis | mehrere API-Anfragen; abhängige Requests; nebenläufige Requests; Race Conditions; Abbrechen von Requests; Timeouts; Retry-Strategien; Debouncing; Throttling; Loading-, Error- und Success-States |
| 34 | dom-manipulation | Aufbau des DOM; DOM Tree; Nodes und Elements; querySelector und querySelectorAll; Elemente erstellen und entfernen; Attribute verändern; classList; dataset; textContent vs. innerHTML; DocumentFragment; Live Collections vs. Static Collections |
| 35 | event-handling | addEventListener; removeEventListener; Event Object; Event Target; currentTarget; preventDefault(); stopPropagation(); stopImmediatePropagation(); once, passive und capture; Custom Events |
| 36 | event-propagation | Capturing Phase; Target Phase; Bubbling Phase; Event Delegation; dynamisch erzeugte Elemente; closest(); verschachtelte Event Listener; Performance und Speicherverwaltung; typische Fehlerfälle |
| 37 | browser-storage | localStorage; sessionStorage; Cookies; IndexedDB-Grundlagen; JSON.stringify(); JSON.parse(); Storage Events; Lebensdauer und Einschränkungen; Sicherheitsaspekte; Vergleich der Speichertechnologien |
| 38 | browser-apis | window und document; Location API; History API; URL und URLSearchParams; Clipboard API; Intersection Observer; Mutation Observer; Resize Observer; Geolocation im Überblick |
| 39 | web-workers | Main Thread; Web Workers; Kommunikation mit postMessage; Structured Clone; Transferable Objects; Einsatzgebiete; Service Worker im Überblick; Unterschiede und Grenzen |
| 40 | module | ES Modules; import und export; Named und Default Exports; Module Scope; Live Bindings; Dynamic Imports; CommonJS im Vergleich; Circular Dependencies; Tree Shaking; Top-Level Await |
| 41 | error-handling | Error Types; throw; try, catch und finally; eigene Error-Klassen; Fehlerweitergabe; synchrone und asynchrone Fehler; Unhandled Promise Rejections; sinnvolle Fehlerbehandlung |
| 42 | debugging | Browser DevTools; Breakpoints; Conditional Breakpoints; Watch Expressions; Call Stack analysieren; Scope untersuchen; Network Tab; console.table und console.trace; Debugging asynchroner Abläufe; Memory Leaks erkennen |
| 43 | iterators-generators | Iterable Protocol; Iterator Protocol; Symbol.iterator; for…of vs. for…in; eigene Iteratoren; Generator Functions; yield; Lazy Evaluation; Async Iterators; for await…of |
| 44 | proxy-reflect | Funktionsweise von Proxy; Proxy Traps; get und set; Reflect API; Validierung von Objektzugriffen; Beobachtung von Änderungen; Grundlagen reaktiver Systeme; Grenzen und typische Fehler |
| 45 | design-patterns | Factory; Module Pattern; Observer; Publish-Subscribe; Strategy; Singleton; Dependency Injection als Konzept; Composition over Inheritance; Einsatzgebiete und Nachteile |
| 46 | clean-code | aussagekräftige Benennung; kleine verständliche Funktionen; Single Responsibility Principle; DRY; KISS; YAGNI; Guard Clauses; Early Returns; tiefe Verschachtelung vermeiden; Umgang mit Side Effects; Refactoring; Wartbarkeit und Lesbarkeit |
| 47 | typische-fehler | unbeabsichtigte Typumwandlung; Referenzfehler; ungewollte Mutationen; fehlerhafte Vergleiche; Probleme mit this; Closure-Probleme; asynchrone Fehler; Race Conditions; Memory Leaks; fehlerhafte Array-Methoden; häufige Anti-Patterns |
| 48 | interviewvorbereitung | Junior-, Professional- und Senior-Fragen; Codeausgaben vorhersagen; Fehler erkennen und beheben; Refactoring-Aufgaben; Array-Methoden selbst implementieren; Debounce und Throttle implementieren; Closures implementieren; asynchrone Aufgaben; praxisnahe Coding Challenges; umfangreicher Abschlusstest |

### Visualisierungen nach Lektion (Vorgabe Abschnitt 6)

| Thema | Lektion(en) | Inhalt |
|---|---|---|
| Referenzen und Speicher | variablen-datentypen, values-references, mutability, garbage-collection | Variablen und Objekte, Verbindungen, Mutation vs. Neuzuweisung, Shallow/Deep Copy, Erreichbarkeit |
| Call Stack | execution-context-call-stack, funktionen | Aufrufe hinzufügen/entfernen, aktuelle Zeile, lokale Variablen, Rückgabewerte, Rekursion |
| Scope und Closures | scope-lexical-environment, closures | verschachtelte Scopes, Scope Chain, Lebensdauer, mehrere unabhängige Closures |
| Hoisting | hoisting-tdz | Bindungen anlegen, Initialisierung, var/let/const, TDZ |
| Event Loop | sync-async, event-loop | Call Stack, Web APIs, Task Queue, Microtask Queue, Timer, Rendering, Konsole |
| Promises | promises, async-await | Zustände, Chaining, Fehlerweitergabe, all/race/allSettled/any |
| Array-Methoden | map-filter-reduce, funktionale-programmierung | Iterationen, Element, Index, Rückgabe des Callbacks, Akkumulator, Ergebnis |
| Prototypen | prototypen-vererbung, klassen-oop | Objektstruktur, Prototype Chain, Property Lookup, Überschreiben, Klassen ↔ Prototypen |
| Event Propagation | event-propagation, event-handling | DOM-Baum, Capturing/Target/Bubbling, stopPropagation, preventDefault, Delegation |
