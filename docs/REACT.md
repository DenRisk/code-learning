# React-Kurs: Kursplan und Regeln

Stand: 29. Dezember 2026, React 19.3.1. Vom Nutzer am 29. Dezember 2026 freigegeben. Kursplan in Daten: `src/data/curriculum/react.ts`. Gilt zusätzlich zu `docs/LEKTIONEN-SCHREIBEN.md` (Dateien, Frontmatter, YAML, MDX).

13 Kategorien, 48 Lektionen, so groß wie JavaScript und TypeScript.

## Rahmen

- **Für wen:** Entwickler mit Erfahrung in JavaScript und TypeScript, die sich auf Bewerbungen vorbereiten und viel am Handy lesen.
- **Code:** TypeScript (`.tsx`), Funktionskomponenten und Hooks. Klassenkomponenten nur in einer Lektion, als „klassisch“ markiert.
- **Modern zuerst:** React 19.3 mit Actions, `use`, React Compiler und Server Components. Älteres (`forwardRef`, Klassen, `useMemo` überall) kommt vor, weil es in bestehenden Projekten und Interviews zählt.
- **Stil und Länge:** wie `docs/JAVASCRIPT.md`: Problem zuerst, leichte Sprache, höchstens etwa 3.000 Wörter, zwei Beispiele pro Konzept, 3 Übungen, 4–5 Interviewfragen, 5–6 Quizfragen. Karteikarten entstehen gleich mit.
- **Beispiel:** ein kleiner Shop (Produkte, Warenkorb, Bestellungen) zieht sich durch den Kurs. Jede Lektion bleibt trotzdem einzeln verständlich.
- **Demos:** Die Seite selbst läuft mit React 19.3. Demos zeigen deshalb **echtes React**, keinen Nachbau. Höchstens 640 px hoch bei 375 px Breite (`MiniPlayground`).
- **Nur als Modell möglich:** Server Components, Server Functions und alles mit Server (die Seite ist ein statischer Export), StrictMode-Doppelläufe und Entwicklungswarnungen (gibt es im fertigen Build nicht) und die Ausgabe des React Compilers (vorab erzeugt). Solche Demos tragen den Hinweis „Vereinfachtes Modell“.

## Kursplan

Priorität: **I** = Interview, **P** = Praxis, **V** = Vertiefung.

### 1. Grundlagen

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 1 | Was ist React? (`was-ist-react`) | UI als Funktion des Zustands, deklarativ und imperativ, Bibliothek oder Framework, Projekt starten (Vite oder Framework, Create React App ist abgekündigt) | Dieselbe Änderung mit DOM-Befehlen und mit React | I |
| 2 | JSX verstehen (`jsx`) | Was aus JSX wird, Ausdrücke in Klammern, Fragmente, Unterschiede zu HTML, Escaping und `dangerouslySetInnerHTML` | JSX eintippen und das Element-Objekt sehen | I P |
| 3 | Komponenten und Props (`komponenten-props`) | Props lesen, Standardwerte, `children`, Props sind schreibgeschützt, Datenfluss nach unten | Props ändern, Karte ändert sich | I P |
| 4 | Bedingungen und Listen (`bedingungen-listen`) | `&&` und die Falle mit `0`, ternärer Operator, `map`, was `key` leistet | Eingaben wandern beim Index als `key` mit | I P |

### 2. Events und State

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 5 | Events in React (`events`) | Handler übergeben statt aufrufen, synthetische Events, Propagation, `preventDefault` | Klickweg durch drei Ebenen | P |
| 6 | useState (`use-state`) | Warum eine Variable nicht reicht, State je Instanz, Startwert als Funktion | Variable und State nebeneinander | I P |
| 7 | State als Snapshot und Batching (`state-snapshot-batching`) | Alter Wert nach `set…`, Updater-Funktion, Batching, `flushSync` | Warteschlange der Updates Schritt für Schritt | I |
| 8 | Objekte und Arrays im State (`objekte-arrays-state`) | Kopieren statt ändern, verschachtelte Daten, Immer kurz | Mutation zeigt keine Änderung, Kopie schon | I P |
| 9 | State gut strukturieren (`state-struktur`) | Ableiten statt doppelt speichern, State nach oben heben, kontrollierte Komponenten | Zwei Filter laufen auseinander, dann ein gemeinsamer State | I P |

### 3. Wie React rendert

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 10 | Render und Commit (`render-commit`) | Auslöser, Render, Commit, Paint. Wann rendert eine Komponente neu? | Baum, der jeden Render aufleuchten lässt | I |
| 11 | Reconciliation und key (`reconciliation-key`) | Virtual DOM ohne Mythen, State hängt an der Position, State mit `key` zurücksetzen | Chat-Eingabe bleibt oder verschwindet | I |
| 12 | Reine Komponenten und StrictMode (`reine-komponenten-strictmode`) | Regeln von React, Nebenwirkungen im Render, warum in der Entwicklung doppelt gerendert wird | Unreiner Zähler zählt falsch | I V |

### 4. Refs und Effects

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 13 | Refs und der DOM (`refs-dom`) | `useRef`, Ref oder State, `ref` als Prop, Cleanup bei Ref-Callbacks, `useImperativeHandle`, `forwardRef` klassisch, Fragment Refs (19.3) | Fokus setzen und scrollen | I P |
| 14 | useEffect verstehen (`use-effect`) | Synchronisieren mit etwas außerhalb von React, Abhängigkeiten, Cleanup, Reihenfolge | Verbinden und Trennen im Protokoll | I P |
| 15 | Effect-Abhängigkeiten im Griff (`effect-abhaengigkeiten`) | Stale Closure, Endlosschleife, Objekte und Funktionen als Abhängigkeit, `useEffectEvent` | Intervall mit altem und aktuellem Wert | I P |
| 16 | Wann du keinen Effect brauchst (`kein-effect`) | Berechnen beim Rendern, Logik im Handler, Zurücksetzen mit `key` | Doppelter Render durch unnötigen Effect | I P |
| 17 | useLayoutEffect und Timing (`use-layout-effect`) | Vor und nach dem Paint, Messen ohne Flackern, `useInsertionEffect` in einem Satz | Tooltip springt oder sitzt sofort | V |

### 5. Hooks und Logik teilen

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 18 | Regeln der Hooks und eigene Hooks (`eigene-hooks`) | Warum die Reihenfolge zählt, Logik auslagern, Rückgabe gestalten, `useDebugValue` in einem Satz | Hook-Liste verrutscht (Modell), `useDebounce` live | I P |
| 19 | useReducer (`use-reducer`) | Aktionen statt vieler Setter, Reducer rein halten, Vergleich mit `useState` | Warenkorb mit Aktions-Protokoll | I P |
| 20 | Context (`context`) | Prop Drilling, Provider, wer neu rendert, Context aufteilen, wann nicht | Theme-Wechsel und seine Renders | I P |
| 21 | React mit TypeScript (`react-typescript`) | Props, `children`, Events, Refs, Hooks und generische Komponenten typisieren | Typfehler finden | I P |

### 6. Komponentenmuster

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 22 | Komposition und Muster (`komposition-muster`) | Slots, Compound Components, Render Props und Higher-Order Components klassisch, wann ein Hook reicht | Tabs als Compound Component | I P |
| 23 | Portale und Dialoge (`portale-dialoge`) | `createPortal`, Events durch Portale, natives `<dialog>`, Fokus | Menü wird abgeschnitten, dann im Portal | P |
| 24 | Fehler abfangen (`fehler-abfangen`) | Error Boundaries, was sie nicht fangen, Zurücksetzen, `onCaughtError` | Ein Widget stürzt ab, die Seite bleibt | I P |
| 25 | Klassenkomponenten lesen (`klassenkomponenten`) | Lifecycle und Hooks im Vergleich, `this`, `PureComponent`, Umbau in Funktionen | Lifecycle neben Effect | I V |

### 7. Formulare

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 26 | Formulare: kontrolliert und unkontrolliert (`formulare`) | `value` und `defaultValue`, `FormData`, typische Warnungen | Beide Varianten mit Render-Zähler | I P |
| 27 | Actions und optimistische Updates (`actions`) | `action`, `useActionState`, `useFormStatus`, `useOptimistic` | Kommentar senden, Fehler rollt zurück | I P |
| 28 | Formulare in der Praxis (`formulare-praxis`) | Validierung mit zod, barrierefreie Fehler mit `useId`, React Hook Form | Fehlermeldungen mit Fokus | P |

### 8. Daten laden

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 29 | Daten laden mit Effects (`daten-laden`) | Lade- und Fehlerzustand, Race Condition, `AbortController`, warum das schnell zu viel wird | Alte Antwort überschreibt neue | I P |
| 30 | Suspense und use (`suspense-use`) | Ladezustände deklarativ, `use` mit Promise und Context, Wasserfälle, Grenzen setzen | Eine große oder drei kleine Grenzen | I |
| 31 | Server State mit TanStack Query (`tanstack-query`) | Cache, `staleTime`, Mutationen, Invalidierung | Cache-Zustände live | I P |

### 9. Performance

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 32 | memo, useMemo und useCallback (`memo`) | Referenzgleichheit, wann es hilft und wann nicht, State nach unten schieben | Render-Zähler mit und ohne `memo` | I P |
| 33 | React Compiler (`react-compiler`) | Was er automatisch merkt, Voraussetzungen, Lint-Regeln, was mit altem `useMemo` passiert | Code vorher und nachher (vorab erzeugt) | I P |
| 34 | Concurrent Rendering (`concurrent-rendering`) | Fiber in Kurzform, dringend und nicht dringend, `useTransition`, `useDeferredValue` | Tippen bleibt flüssig | I V |
| 35 | Messen und verbessern (`messen-verbessern`) | React DevTools, `<Profiler>`, Performance Tracks, `lazy`, lange Listen | Langsame Komponente finden | P |
| 36 | ViewTransition und Activity (`view-transition-activity`) | Animierte Übergänge (seit 19.3), verstecken und State behalten (seit 19.2) | Liste sortieren mit Animation | V |

### 10. State und Routing

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 37 | State-Strategie (`state-strategie`) | Lokal, geteilt, URL, Server, global: wohin gehört was? | Zustand richtig einsortieren | I P |
| 38 | Zustand und Redux Toolkit (`zustand-redux-toolkit`) | Store, Selektoren, `useSyncExternalStore`, Slices, Vergleich mit Context | Selektor und seine Renders | I P |
| 39 | React Router (`react-router`) | Routen, verschachtelte Layouts, Loader und Actions, Suchparameter, Fokus nach dem Seitenwechsel | URL und Komponentenbaum | P |

### 11. React auf dem Server

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 40 | SSR und Hydration (`ssr-hydration`) | HTML vom Server, Hydration-Fehler, Streaming, `browser()` (seit 19.3) | Uhrzeit weicht ab (Modell) | I P |
| 41 | Server Components (`server-components`) | Was nie im Browser landet, `'use client'` als Grenze, was über die Grenze darf | Komponenten einsortieren (Modell) | I |
| 42 | Server Functions und Sicherheit (`server-functions`) | `'use server'`, Eingaben und Rechte prüfen, die Sicherheitslücken vom Dezember 2025 | Anfrage nachverfolgen (Modell) | I P |
| 43 | Next.js im Überblick (`nextjs`) | App Router, Layouts, statisch und dynamisch, Caching | Ordner werden zu Seiten (Modell) | I P |

### 12. Qualität

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 44 | React testen (`react-testen`) | Vitest und Testing Library, Verhalten statt Interna, `findBy`, `act`, Requests ersetzen | Welche Abfrage passt? | I P |
| 45 | Architektur und Styling (`architektur-styling`) | Ordner nach Features, Komponenten schneiden, CSS Modules, Tailwind, CSS-in-JS, Antipatterns | Zu große Komponente zerlegen | I P |

### 13. Interview

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 46 | Typische Fehler und Debugging (`typische-fehler`) | Fehlermeldungen lesen, zu viele Renders, veralteter State, DevTools | Fehler dem Auslöser zuordnen | I P |
| 47 | Interviewvorbereitung und Coding Challenges (`interviewvorbereitung`) | Ausgaben vorhersagen, Klassiker bauen (Suche, Tic-Tac-Toe, Formular), Antworten zum Mitnehmen | Ausgabe vorhersagen | I |
| 48 | Abschlusstest (`abschlusstest`) | Fragen über alle Lektionen, wie bei CSS und HTML | – | I |

## Regeln für Lektionen

**Stil, Aufbau und Länge** wie `docs/JAVASCRIPT.md` (Abschnitte „Erklärstil“ und „Übungen, Interview, Wissenstest“): vom Problem zur Definition, Themen als `##`, höchstens etwa 3.000 Wörter, keine `<Stufe>`. Was dort über `js run` und CodeStepper steht, gilt hier nicht.

**Beispiel-Domäne:** kleiner Shop, englische Bezeichner und Werte, Kommentare deutsch, Preise in Cent.

```tsx
type Product = { id: number; name: string; price: number; inStock: boolean };
const products: Product[] = [
  { id: 1, name: 'Keyboard', price: 4999, inStock: true },
  { id: 2, name: 'Mouse', price: 1999, inStock: false },
];
```

**Codeblöcke** sind `tsx` (oder `ts`, `html`, `bash`) und werden mit dem echten TypeScript-Compiler geprüft: `node scripts/check-twoslash.mjs react/<slug>`. Jeder Block muss für sich gültig sein. Was der Leser nicht sehen soll (Imports, Typen aus einem früheren Block), steht über `// ---cut---`. Erwartete Fehler stehen als `// @errors: 2741` im Code. `` ```tsx twoslash `` nur, wenn Fehler oder abgeleitete Typen (`// ^?`) sichtbar sein sollen, sonst reicht `` ```tsx ``.

**Echte Ergebnisse:** Konsolenausgaben, Renderzahlen, Warnungen und HTML nie aus dem Gedächtnis, sondern mit echtem React im Browser nachprüfen. Reihenfolge und Anzahl hängen davon ab, ob Entwicklung oder Produktion läuft und ob `<StrictMode>` aktiv ist. Im Text dazusagen, wo es das Ergebnis ändert (Standard im Text: ohne StrictMode).

**Demos:** echtes React in `src/components/react/demos/react/<Name>Demos.tsx` mit `MiniPlayground`. Render-Zähler dürfen beim Rendern nichts in den State schreiben. Die Demo muss auch unter StrictMode stimmen oder sagen, was sie zeigt.

**Karteikarten** (`notes`) entstehen mit der Lektion: 8–12 Karten, Fakten nur aus der Lektion.

## Schon woanders erklärt

Hier nur verlinken und das React-Eigene zeigen:

- **Hydration, SSR, SSG, Streaming:** `performance/hydration-streaming`, `performance/csr-ssr-ssg`
- **Code Splitting:** `performance/code-splitting`
- **Closures, Immutability, Promises, Event Loop:** JavaScript-Kurs
- **Discriminated Unions, typsicherer State, Formulardaten:** TypeScript-Kurs
- **Host-Element, Custom Elements, Formular-Actions aus HTML-Sicht:** `html/html-in-frameworks`
- **View Transitions im Browser:** `css/view-transitions`
- **Dialoge, Live-Regionen, Fokus:** Accessibility-Kurs

Bewusst nicht dabei: React Native, alte Context-API, Create React App als Anleitung, Relay, experimentelle APIs (`taint…`, DevTools für Agenten). Testing und Web-Sicherheit bekommen später eigene Themen, hier steht nur der React-Teil.

## Geprüfte Fakten (29. Dezember 2026)

- React 19.3.0 erschien am 9. September 2026, aktuell ist 19.3.1. Neu und stabil: `<ViewTransition>`, `addTransitionType`, Fragment Refs, `browser()`, Trusted Types. `<Activity>` und `useEffectEvent` gibt es seit 19.2 (Oktober 2025).
- **Transitions laufen seit 19.3 unabhängig voneinander** (Changelog). Die Doku-Seite zu `useTransition` sagt noch, sie würden zusammengefasst. Es gilt der Changelog, in der Lektion selbst nachprüfen.
- React Compiler 1.0 ist seit Oktober 2025 stabil und unterstützt React 17 bis 19. Die Doku empfiehlt ihn für neuen Code, `useMemo` und `useCallback` bleiben für gezielte Kontrolle.
- `forwardRef` ist seit React 19 nicht mehr nötig und soll später abgekündigt werden.
- Create React App ist seit Februar 2025 für neue Projekte abgekündigt.
- Server Components: kritische Lücke vom 3. Dezember 2025, behoben in 19.0.1, 19.1.2 und 19.2.1. Zwei weitere Lücken folgten am 11. Dezember 2025. Deren erste Korrekturen (bis 19.2.3) waren unvollständig. In der Lektion deshalb zur jeweils neuesten Version raten. 2026 folgten weitere Meldungen, am 14. Oktober eine zweite kritische Lücke (CVE-2026-126187, behoben in 19.0.9, 19.1.10, 19.2.9 und 19.3.1; nachgeprüft in den GitHub-Advisories von React).
- Versionen auf npm: React Router 8.5.5 (react.dev nennt noch v7), TanStack Query 5.109, React Hook Form 7.94, Zustand 5.1.1, Redux Toolkit 2.17, Testing Library 16.3, Next.js 16.5.3 (im Projekt 16.5.0), Vite 8.4.6.

Quellen: react.dev (Doku und Blog), Changelog im React-Repository, npm. Jede Lektion prüft ihre Fakten vor dem Schreiben noch einmal selbst.

## Vorgehen

Acht Runden mit je sechs Lektionen in der Reihenfolge oben, wie beim JavaScript-Kurs. Jede Runde endet mit den üblichen Prüfungen (Fakten, Codebeispiele, Höhe am Handy, Barrierefreiheit, Build). Veröffentlicht wird nur auf Wunsch des Nutzers.
