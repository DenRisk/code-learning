# Testing-Kurs: Kursplan und Regeln

Stand: 29. Dezember 2026, Vitest 5.1 und Playwright 1.66. Vom Nutzer am 29. Dezember 2026 freigegeben. Kursplan in Daten: `src/data/curriculum/testing.ts`. Gilt zusätzlich zu `docs/LEKTIONEN-SCHREIBEN.md` (Dateien, Frontmatter, YAML, MDX).

8 Kategorien, 32 Lektionen, so groß wie Performance.

## Rahmen

- **Für wen:** Entwickler mit Erfahrung in JavaScript und TypeScript, die sich auf Bewerbungen vorbereiten und viel am Handy lesen.
- **Ohne Framework:** Der Kurs erklärt Testen allgemein, mit reinem TypeScript und dem DOM. Wie man React und Angular testet, steht in deren Kursen und wird verlinkt.
- **Werkzeuge:** Vitest für Unit- und Integrationstests, Testing Library für den DOM, Mock Service Worker für Requests, Playwright für den Browser. Jest und Cypress kommen vor, weil sie in bestehenden Projekten und Interviews zählen: jeweils die Unterschiede, kein eigener Kurs.
- **Stil und Länge:** wie `docs/JAVASCRIPT.md`: Problem zuerst, leichte Sprache, höchstens etwa 3.000 Wörter, zwei Beispiele pro Konzept, 3 Übungen, 4–5 Interviewfragen, 5–6 Quizfragen. Karteikarten entstehen gleich mit.
- **Beispiel:** ein kleiner Shop (Versandkosten, Rabatt, Warenkorb, Kasse) zieht sich durch den Kurs. Jede Lektion bleibt trotzdem einzeln verständlich.
- **Demos:** höchstens 640 px hoch bei 375 px Breite (`MiniPlayground`). Leser schalten Fehler im Code ein und aus und sehen, welcher Test rot wird. Eigener Code wird nicht eingegeben und ausgeführt.
- **Nur als Modell möglich:** Vitest und Playwright laufen nicht auf der Seite (statischer Export). Demos führen die echten Shop-Funktionen aus, die Testanzeige ist nachgebaut und trägt den Hinweis „Vereinfachtes Modell“.

## Kursplan

Priorität: **I** = Interview, **P** = Praxis, **V** = Vertiefung.

### 1. Grundlagen

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 1 | Warum testen? (`warum-testen`) | Was ein Test leistet und was nicht, Regressionen, Sicherheit beim Umbauen, was Tests kosten | Kleine Änderung am Rabatt: mit und ohne Tests | I |
| 2 | Testarten und Testpyramide (`testarten`) | Statische Prüfung, Unit, Integration, End-to-End, Pyramide und Trophy, warum „Unit“ für jeden etwas anderes heißt | Einen Fehler einbauen und sehen, welche Testart ihn findet | I P |
| 3 | Der erste Test mit Vitest (`erster-test`) | Einrichten, `test` und `expect`, Aufbau in drei Schritten (Arrange, Act, Assert), Fehlermeldung lesen, Unterschiede zu Jest | Test Schritt für Schritt laufen lassen | I P |
| 4 | Erwartungen und Matcher (`matcher`) | `toBe`, `toEqual`, `toStrictEqual`, Kommazahlen, `toThrow`, Teile vergleichen, aussagekräftige Meldungen | Zwei Werte, mehrere Matcher: grün oder rot? | I P |
| 5 | Was einen guten Test ausmacht (`gute-tests`) | Verhalten statt Interna, ein Grund zum Scheitern, Namen, lesbar statt trickreich, Tests von KI prüfen | Umbau ohne Verhaltensänderung: welcher Test bricht? | I P |

### 2. Unit-Tests

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 6 | Die richtigen Testfälle finden (`testfaelle`) | Äquivalenzklassen, Grenzwerte, Fehlerfälle, `test.each` | Versandkosten-Grenze: welche Werte finden den Fehler? | I P |
| 7 | Aufräumen und Testdaten (`setup-testdaten`) | `beforeEach`, geteilter Zustand, Reihenfolge, Factory-Funktionen für Testdaten, Fixtures | Zwei Tests stören sich, Reihenfolge tauschen | I P |
| 8 | Asynchronen Code testen (`async-testen`) | `await`, `resolves` und `rejects`, der Test, der immer grün ist, Timeout | Mit und ohne `await`: Ablauf im Zeitstrahl | I P |
| 9 | Zeit und Zufall kontrollieren (`zeit-zufall`) | Fake Timer, festes Datum, Zeitzonen, Zufall mit festem Startwert | Debounce vorspulen, ohne zu warten | I P |
| 10 | Testgetrieben entwickeln (`tdd`) | Testliste, rot, grün, aufräumen, wann es hilft und wann nicht, BDD in Kurzform | Rabattregel in fünf Schritten | I |

### 3. Abhängigkeiten ersetzen

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 11 | Stub, Spy, Mock und Fake (`test-doubles`) | Die fünf Begriffe, Zustand oder Aufrufe prüfen, zwei Schulen: möglichst echt oder möglichst isoliert | Bestellung mit fünf Ersatzobjekten | I |
| 12 | Mocks mit Vitest (`mocks-vitest`) | `vi.fn`, `vi.spyOn`, `vi.mock` und warum es nach oben wandert, zurücksetzen, `jest.mock` im Vergleich | Aufrufe eines Mocks live sehen | I P |
| 13 | Testbaren Code schreiben (`testbarer-code`) | Abhängigkeiten übergeben, Logik von Nebenwirkungen trennen, wann viele Mocks ein Warnzeichen sind | Dieselbe Funktion vor und nach dem Umbau | I P |
| 14 | Requests ersetzen mit MSW (`requests-msw`) | Netzwerk statt `fetch` ersetzen, Handler, Fehler und Ladezeiten, unbekannte Requests melden | Antwort umschalten: Erfolg, 500, leer | I P |

### 4. Oberfläche testen

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 15 | Den DOM testen (`dom-testen`) | Testing Library ohne Framework, jsdom, happy-dom und was ihnen fehlt, was in einen Oberflächentest gehört | Was jsdom nicht kann: Layout wird 0 | I P |
| 16 | Elemente finden und bedienen (`elemente-bedienen`) | Suche nach Rolle und Name, `getBy`, `queryBy`, `findBy`, `user-event` statt `fireEvent` | Abfrage wählen, Treffer leuchtet auf | I P |
| 17 | Tests im echten Browser (`browser-mode`) | Vitest Browser Mode, wann er jsdom ersetzt, Geschwindigkeit, Abgrenzung zu Playwright | Derselbe Test in jsdom und im Browser | P V |
| 18 | Snapshots und Bildvergleiche (`snapshots`) | Snapshot-Dateien, wann sie nerven, Inline-Snapshots, Screenshots vergleichen | Kleine Änderung: Snapshot oder gezielte Prüfung | I P |
| 19 | Barrierefreiheit automatisch prüfen (`a11y-automatisch`) | axe im Test, was es findet und was nicht, Rollen und Fokus gezielt prüfen, ARIA-Snapshots | Formular mit und ohne Label | P |

### 5. Zusammenspiel testen

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 20 | Integrationstests für APIs (`integrationstests`) | HTTP-Schnittstelle testen, echte Datenbank im Container oder Ersatz, Daten je Test trennen | Fehler in der Abfrage: Ersatz bleibt grün | I P |
| 21 | Verträge zwischen Frontend und Backend (`contract-tests`) | Warum Mocks veralten, Antworten mit einem Schema prüfen, OpenAPI, Pact in Kurzform | Backend benennt ein Feld um | I V |

### 6. End-to-End mit Playwright

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 22 | Der erste End-to-End-Test (`playwright-start`) | Einrichten, ein Kaufweg, Browser und Projekte, Vergleich mit Cypress | Kaufweg Schritt für Schritt | I P |
| 23 | Locators und automatisches Warten (`locators-warten`) | Stabile Locators, was Playwright vor einem Klick prüft, Prüfungen, die selbst warten | Knopf wird erst später klickbar | I P |
| 24 | Login, Testdaten und Struktur (`e2e-struktur`) | Anmeldung wiederverwenden, Daten vorbereiten, Page Objects und Fixtures, Netzwerk ersetzen | Zwei Tests teilen sich einen Nutzer | I P |
| 25 | Flaky Tests finden und beheben (`flaky-tests`) | Typische Ursachen, Trace Viewer, warum Wiederholen nur überdeckt, Quarantäne | Derselbe Test zehnmal: Ursache suchen | I P |

### 7. Tests im Alltag

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 26 | Coverage richtig lesen (`coverage`) | Zeilen, Zweige, Funktionen, warum 100 % nichts beweisen, sinnvolle Grenzen | Volle Abdeckung, Fehler trotzdem da | I P |
| 27 | Tests testen: Mutation und Property-based Testing (`mutation-property`) | Fehler einbauen lassen mit Stryker, Eigenschaften statt Beispiele mit fast-check | Mutant überlebt oder wird entdeckt | V |
| 28 | Tests in der CI (`tests-in-ci`) | Reihenfolge, parallel laufen, aufteilen, Wiederholungen, Berichte, schnelle Rückmeldung | Pipeline umordnen, Wartezeit sehen (Modell) | I P |
| 29 | Alten Code absichern (`legacy-code`) | Ist-Verhalten festhalten, Nahtstellen finden, in kleinen Schritten umbauen | Unbekannte Funktion mit Tests erkunden | I P |
| 30 | Teststrategie für ein Projekt (`teststrategie`) | Nach Risiko entscheiden, was nicht getestet wird, typische Antipatterns, Team-Regeln | Für vier Projekte die Verteilung wählen | I P |

### 8. Interview

| Nr. | Lektion | Inhalt | Demo-Idee | Prio |
|---|---|---|---|---|
| 31 | Interviewvorbereitung (`interviewvorbereitung`) | „Wie würdest du das testen?“ beantworten, Tests reviewen, Funktion live testen, Antworten zum Mitnehmen | Review: Was ist an diesem Test falsch? | I |
| 32 | Abschlusstest (`abschlusstest`) | Fragen über alle Lektionen, wie bei CSS, HTML und React | – | I |

## Regeln für Lektionen

**Stil, Aufbau und Länge** wie `docs/JAVASCRIPT.md` (Abschnitte „Erklärstil“ und „Übungen, Interview, Wissenstest“): vom Problem zur Definition, Themen als `##`, höchstens etwa 3.000 Wörter, keine `<Stufe>`. Was dort über `js run` und CodeStepper steht, gilt hier nicht.

**Beispiel-Domäne:** derselbe Shop wie im React-Kurs, englische Bezeichner und Testnamen, Kommentare deutsch, Preise in Cent.

Diese Funktionen gelten in allen Lektionen gleich:

```ts
type CartItem = { id: number; name: string; price: number; quantity: number };

/** Summe aus Preis mal Menge */
function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.price * i.quantity, 0);
}

/** Ab 50 € ist der Versand kostenlos */
function shippingCost(total: number): number {
  return total >= 5000 ? 0 : 499;
}

/** Rabatt in Prozent, auf ganze Cent gerundet */
function applyDiscount(total: number, percent: number): number {
  if (percent < 0 || percent > 100) {
    throw new RangeError('percent must be between 0 and 100');
  }
  return Math.round((total * (100 - percent)) / 100);
}
```

Ab Lektion 11 kommt eine Bestellung dazu, deren Umgebung man ersetzen muss. Auch sie bleibt überall gleich (Lektionen dürfen Teile weglassen, aber nichts umbenennen):

```ts
type Order = { id: string; email: string; total: number };

interface Payment { charge(amount: number): Promise<{ ok: boolean }> }
interface Mailer { send(to: string, text: string): Promise<void> }
interface OrderStore { save(order: Order): Promise<void>; find(id: string): Promise<Order | undefined> }

type Deps = { payment: Payment; mailer: Mailer; orders: OrderStore };

/** Bezahlen, speichern, Bestätigung schicken. Bei abgelehnter Zahlung passiert nichts weiter. */
async function placeOrder(order: Order, { payment, mailer, orders }: Deps): Promise<'paid' | 'declined'> {
  const result = await payment.charge(order.total);
  if (!result.ok) return 'declined';
  await orders.save(order);
  await mailer.send(order.email, `Order ${order.id} confirmed`);
  return 'paid';
}
```

Für die Oberfläche (ab Lektion 15) gibt es ein kleines Gutschein-Formular ohne Framework, ebenfalls überall gleich:

```ts
/** Gutschein-Formular. `check` liefert den Rabatt in Prozent, 0 heißt: unbekannter Code */
function mountCoupon(root: HTMLElement, check: (code: string) => Promise<number>) {
  root.innerHTML = `
    <form>
      <label>Coupon code <input name="code" required></label>
      <button>Apply</button>
      <p role="status"></p>
    </form>`;
  const form = root.querySelector('form')!;
  const status = root.querySelector('p')!;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = String(new FormData(form).get('code'));
    const percent = await check(code);
    status.textContent = percent ? `${percent}% off` : 'Unknown coupon';
  });
}
```

**Codeblöcke** sind `ts` (oder `tsx`, `html`, `bash`). Was der Leser nicht sehen soll (Imports, Dateien aus einem früheren Block), steht über `// ---cut---`. Jeder Block muss für sich gültig sein. Zwei Prüfungen, beide mit `TEST_LAB=<ordner>`:

- `node scripts/check-twoslash.mjs testing/<slug>`: Typen, mit den echten Typen von Vitest, Testing Library und MSW.
- `node scripts/check-tests.mjs testing/<slug>`: führt jeden Block, der aus `'vitest'` importiert, wirklich aus. Alle Tests müssen grün sein. Soll einer scheitern, steht `// @fails: Teil der Meldung` im Code (für Leser unsichtbar). `--show` zeigt die Ausgabe von Vitest. Für den DOM steht `// @vitest-environment jsdom` im Block (nur über `// ---cut---`, sonst sieht es der Leser). Mit `// @browser` läuft der Block im echten Chromium (Browser Mode). Blöcke mit `@playwright/test` laufen mit Playwright gegen den kleinen Shop aus `scripts/test-shop.mjs` (`baseURL` ist gesetzt).

`TEST_LAB` ist ein Ordner außerhalb des Projekts mit `npm i -D vitest @vitest/coverage-v8 jsdom @testing-library/dom @testing-library/user-event @testing-library/jest-dom msw fast-check typescript @vitest/browser-playwright playwright happy-dom @playwright/test @axe-core/playwright axe-core zod @electric-sql/pglite supertest @types/node @stryker-mutator/core @stryker-mutator/vitest-runner` (Stand der Prüfung: Vitest 5.1.2). Passt der installierte Chromium nicht zur Playwright-Version, zeigt `TEST_BROWSER=<pfad>` auf einen vorhandenen. `ts twoslash` auf der Seite nur ohne Testpakete, denn der Build kennt sie nicht.

**Testanzeige in Demos:** `TestReport` aus `src/components/playground/TestReport.tsx`. Grün und Rot rechnet die Demo mit den echten Shop-Funktionen aus, Meldungen stammen aus einem echten Lauf.

**Echte Ergebnisse:** Jede Testausgabe (grün, rot, Meldung, Diff, Coverage-Zahl) kommt aus einem echten Lauf mit Vitest oder Playwright, nie aus dem Gedächtnis. Die Werkzeuge sind außerhalb des Projekts installiert. Zeiten in Ausgaben weglassen, sie sind auf jedem Rechner anders.

**Karteikarten** (`notes`) entstehen mit der Lektion: 8–12 Karten, Fakten nur aus der Lektion.

## Schon woanders erklärt

Hier nur verlinken und das Allgemeine zeigen:

- **Komponenten in React testen, `act`, Hooks:** `react/react-testen`
- **TestBed, Fixtures, Marble Tests, HttpTestingController:** Angular-Kurs (`testing-grundlagen`, `komponenten-tests`, `async-tests`, `http-router-tests`, `e2e-tests`)
- **Barrierefreiheit von Hand prüfen, Screenreader, Grenzen automatischer Werkzeuge:** `accessibility/testen`, `accessibility/debugging-audits`
- **Promises, Event Loop, Module:** JavaScript-Kurs
- **Performance messen:** Performance-Kurs

Überschneidung mit `angular/e2e-tests`: Dort steht der Weg für Angular, hier die Grundlagen von Playwright.

Bewusst nicht dabei: Lasttests, Sicherheitstests, manuelle Testpläne und Zertifizierungen (ISTQB), Testen von nativen Apps, Selenium, Storybook (nur erwähnt).

## Geprüfte Fakten (29. Dezember 2026)

**Vitest** (Blog, Migrationsseite; Nachmessung mit 5.1.2)
- 5.0 erschien am 3. September 2026, 5.1 am 2. November 2026. Braucht Node ab 22.12 und Vite ab 6.4.
- Seit 5.0 ist `clearMocks` standardmäßig an: Die Aufrufe eines Mocks sind vor jedem Test wieder leer (nachgemessen). `restoreMocks` bleibt aus.
- `test.for` empfiehlt die Vitest-Doku für neuen Code, `test.each` gibt es vor allem wegen Jest. Bei Arrays verteilt `each` auf Parameter, `for` übergibt die Zeile als ein Argument.
- Seit 5.0 wirft `vi.mock` in verschachtelten Blöcken einen Fehler. Ein vergessenes `await` vor `resolves` und `rejects` lässt den Test scheitern. Ältere Artikel sagen hier etwas anderes.
- `vi.restoreAllMocks` und `restoreMocks` betreffen nur Spys. Mocks aus `vi.fn()` behalten ihre Antwort (nachgemessen).
- Vergessenes `await`: vor `resolves`, `rejects` und `expect.poll` wird der Test rot. Ein eigenes Promise mit `then` bleibt grün, höchstens mit „Unhandled Error“ am Ende (nachgemessen).
- Fake Timer lassen `AbortSignal.timeout` und `node:timers/promises` echt. `TZ` am besten in der Config setzen: Ohne Ausgangswert blieb unter Windows nach `vi.unstubAllEnvs()` die andere Zone aktiv (nachgemessen).
- jsdom 31.3 hat `matchMedia` (Fenster fest 1024 × 768, `innerWidth` zu ändern hilft nicht), aber kein Layout, kein `scrollIntoView`, `showModal` und `IntersectionObserver`. happy-dom 21.0 hat diese drei, wertet dafür Regeln in `@layer` nicht aus. Importierte CSS-Dateien sind ohne `css.include` leer (alles nachgemessen).
- Browser Mode ist seit Vitest 4.0 stabil (Vitest-Blog). `toHaveTextContent` verlangt dort den ganzen Text, für einen Teil gibt es `toMatchTextContent`. `expect.element` wartete ohne `actionTimeout` rund 15 s statt der dokumentierten 1000 ms (nachgemessen), deshalb setzt die Beispiel-Config ihn.
- `check-tests.mjs` sieht bei Fehlern aus Playwright nur `STACK_TRACE_ERROR`: dort `// @fails` ohne Text, die Meldung mit `--show` prüfen.
- MSW 3: `http` und `HttpResponse` aus `msw/http`, `setupServer` aus `msw/node`, Option `onUnhandledFrame`.
- `test.sequential` ist entfernt. Neu ist `vi.when` für Antworten je Argument.
- Standard: jede Testdatei ist isoliert, Dateien laufen parallel in eigenen Prozessen (`forks`), Tests in einer Datei nacheinander. Umgebung ist `node`, Coverage läuft über `v8`.
- Browser Mode: Anbieter sind Playwright und WebdriverIO (von der Community gepflegt), dazu `preview` nur für die lokale Vorschau. `vi.spyOn` auf Modul-Exporte geht dort nicht.

**Playwright** (Doku und Release Notes)
- Aktuell ist 1.66. Node 20 wird nicht mehr unterstützt.
- Reihenfolge der Locators laut Doku: Rolle, Text, Label, Platzhalter, Alternativtext, Titel, Test-ID. CSS und XPath sind nicht empfohlen.
- Vor `click` prüft Playwright: sichtbar, ruhig, empfängt Events, aktiv, nicht `inert`. Standardzeiten: Test 30 s, `expect` 5 s, Aktionen ohne eigenes Limit.
- Anmeldung wiederverwenden: Setup-Projekt mit `storageState`, die Datei gehört in `.gitignore`.
- Komponententests laufen seit 1.62 über `fixtures.mount()`. Die alten Pakete `experimental-ct-react` und `-vue` sind entfernt.
- Nachgemessen mit 1.66.1 (Runde 4): Bei `name` reicht ein Teil, Groß- und Kleinschreibung ist egal. Die Fixture `request` hat eigene Cookies, `page.request` teilt sie mit der Seite. Ein `goto` direkt nach dem Klick bricht die laufende Anfrage ab.
- `trace: "on-first-retry"` behält nur die Wiederholung, `retain-on-failure` den roten ersten Versuch. Ein flaky Test lässt den Lauf bestehen, außer mit `failOnFlakyTests` (nachgemessen).
- Nur aus der Doku: `addLocatorHandler`, `toPass`, `networkidle`, IndexedDB und Session Storage bei `storageState`, UI-Modus.
- Es gibt drei mitgelieferte Test-Agenten (Planner, Generator, Healer) und einen MCP-Server.

**Coverage, Mutation, CI, alter Code** (Runde 5, nachgemessen)
- Coverage: Ohne `coverage.include` fehlen Dateien, die kein Test importiert. Bei rotem Test gibt es keinen Bericht. „Uncovered Line #s“ nennt Zeilen mit offenem Zweig erst, wenn alle Zeilen gelaufen sind. Unter einem KI-Agenten lässt Vitest Dateien mit 100 % in der Tabelle weg, für vollständige Tabellen vorher `unset AI_AGENT CLAUDECODE`.
- Nur aus der Doku: `thresholds.autoUpdate`, `perFile`, `reportOnFailure`, Istanbul, Codecov, diff-cover, Jest.
- fast-check 5: kein Default-Import mehr (`import * as fc`). `fc.assert` gibt immer ein Promise zurück. Ohne `await` bleibt der Test grün, nur am Ende steht „Unhandled Error“.
- Stryker 10.3 mit Vitest-Runner: `shippingCost` ergibt fünf Mutanten, mit dem Test für 5000 sind alle getötet. Den Browser Mode unterstützt der Runner laut Doku nicht.
- Berichte zusammenführen: `vitest run --merge-reports` endet mit einem roten Test rot, `playwright merge-reports` grün. Fehlt der Bericht des roten Shards, ist auch Vitest grün. Ob gemergt werden darf, entscheiden die Shards.
- Vitest verbietet `.only`, wenn `CI` gesetzt ist. Playwright braucht dafür `forbidOnly`.
- Die GitHub-Workflows sind nicht gelaufen, nur als YAML geprüft. Action-Versionen aus den READMEs (checkout, setup-node, upload-artifact v7, download-artifact v8).
- Alter Code: `now: Date.now` in einem Vorgabe-Objekt merkt sich die echte Uhr, `vi.setSystemTime` wirkt dann nicht. `() => Date.now()` schreiben.

**Weitere Werkzeuge**
- MSW 3.0 (28. September 2026): nur noch ESM, `http` kommt aus `msw/http`, die Option heißt `onUnhandledFrame` statt `onUnhandledRequest`. Fake Timer müssen für verzögerte Antworten jetzt normal vorgespult werden.
- jest-dom 8 (19. November 2026) unterstützt nur noch Vitest ab 5.
- Der Testrunner von Node ist seit Node 20 stabil.
- Versionen auf npm: Jest 30.5, Cypress 16.7, Testing Library DOM 10.4, user-event 14.6, jsdom 31.3, happy-dom 21.0, Stryker 10.3, fast-check 5.0, Pact 17.1, Testcontainers 12.2, Storybook 11.1, `@axe-core/playwright` 4.14.

**Begriffe und Herkunft**
- „Test Double“ und die fünf Arten stammen von Gerard Meszaros, bekannt durch Martin Fowler. „Solitary“ und „sociable“ stammen von Jay Fields.
- Pyramide: Mike Cohn. Trophy: Kent C. Dodds (2018). Honeycomb: Spotify (2018). Fowler hält den Streit um die Form für zweitrangig, weil „Unit-Test“ verschieden verstanden wird. Feste Prozentzahlen wie 70/20/10 nicht als Regel nennen.
- Coverage: Fowler rät, damit ungetestete Stellen zu finden, und warnt vor Zielwerten.
- TDD in fünf Schritten nach Kent Beck („Canon TDD“, 2023): Liste, ein Test, grün machen, bei Bedarf aufräumen, wiederholen.

Quellen: vitest.dev, playwright.dev, testing-library.com, mswjs.io und deren Release Notes, martinfowler.com, newsletter.kentbeck.com, kentcdodds.com, web.dev, nodejs.org, npm. Teile der langen Playwright-Release-Notes und der Node-Doku sind nur in Zusammenfassung gelesen. Jede Lektion prüft ihre Fakten vor dem Schreiben noch einmal selbst.

## Vorgehen

Fünf Runden in der Reihenfolge oben: Lektionen 1–6, 7–12, 13–18, 19–25 und 26–32. Jede Runde endet mit den üblichen Prüfungen (Fakten, Codebeispiele, Höhe am Handy, Barrierefreiheit, Build). Das Thema wird erst mit Runde 1 auf der Seite aktiv. Veröffentlicht wird nur auf Wunsch des Nutzers.
