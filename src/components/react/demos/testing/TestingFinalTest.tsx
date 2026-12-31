'use client';

import type { ReactNode } from 'react';
import { FinalTest, TextMeasure, rich, type FinalArea, type FinalKind } from '@/components/react/FinalTest';
import { testingGroups } from '@/data/curriculum/testing';

/*
 * Abschließender Wissenstest Testing (Lektion testing/abschlusstest).
 * Hier stehen nur die Fragen, die Bedienung liefert components/react/FinalTest.tsx.
 * Keine Punkte außer „x von y“, kein Timer, nichts wird gespeichert.
 *
 * Vitest und Playwright laufen nicht auf der Seite. Die Ansicht „Ausgabe“ zeigt deshalb entweder
 * reines JavaScript, das wirklich im Browser des Lesers läuft (live), oder die wörtliche Ausgabe
 * eines echten Laufs, ohne Zeiten und Pfade (recorded). Die Beschriftung nennt den Unterschied.
 *
 * Neue Fragen: in AREAS beim passenden Bereich ergänzen (oder einen neuen Bereich anhängen),
 * in SHORT den Kurznamen der Lektion eintragen und die Zahlen in abschlusstest.mdx anpassen.
 */

interface Question {
  id: string;
  /** Slug der Lektion ohne „testing/“ */
  lesson: string;
  kind: FinalKind;
  q: string;
  /** Höchstens 14 Zeilen mit je 41 Zeichen, sonst scrollt der Code am Handy seitlich */
  code?: string;
  options: string[];
  /** Kurze Antworten zweispaltig */
  columns?: boolean;
  answer: number[];
  explain: string;
  measure?: ReactNode;
}

interface Area {
  id: string;
  title: string;
  short?: string;
  questions: Question[];
}

/** Titel der Lektionen aus dem Kursplan */
const TITLES = new Map(testingGroups.flatMap((g) => g.outline ?? []).map((l) => [l.slug, l.title]));

/** Kurze Namen für die Auswertung, dieselben wie in der Tabelle der Lektion */
const SHORT: Record<string, string> = {
  'warum-testen': 'Warum testen?',
  testarten: 'Testarten',
  'erster-test': 'Erster Test',
  matcher: 'Matcher',
  'gute-tests': 'Gute Tests',
  testfaelle: 'Testfälle',
  'setup-testdaten': 'Testdaten',
  'async-testen': 'Async',
  'zeit-zufall': 'Zeit und Zufall',
  tdd: 'TDD',
  'test-doubles': 'Test Doubles',
  'mocks-vitest': 'Mocks',
  'testbarer-code': 'Testbarer Code',
  'requests-msw': 'MSW',
  'dom-testen': 'DOM',
  'elemente-bedienen': 'Elemente',
  'browser-mode': 'Browser Mode',
  snapshots: 'Snapshots',
  'a11y-automatisch': 'Barrierefreiheit',
  integrationstests: 'Integrationstests',
  'contract-tests': 'Verträge',
  'playwright-start': 'Playwright',
  'locators-warten': 'Locators',
  'e2e-struktur': 'E2E-Struktur',
  'flaky-tests': 'Flaky Tests',
  coverage: 'Coverage',
  'mutation-property': 'Mutation und Eigenschaften',
  'tests-in-ci': 'CI',
  'legacy-code': 'Alter Code',
  teststrategie: 'Teststrategie',
  interviewvorbereitung: 'Interview',
};

const TRUE_FALSE = ['Richtig', 'Falsch'];

/** Reines JavaScript, läuft nach dem Prüfen im Browser des Lesers */
const live = (run: () => string) => <TextMeasure run={run} />;

/** Wörtliche Ausgabe eines echten Laufs, ohne Zeiten und Pfade */
const recorded = (text: string, tool = 'Vitest 5.1') => <TextMeasure label={`aufgezeichneter Lauf mit ${tool}`} run={() => text} />;

const AREAS: Area[] = [
  {
    id: 'grundlagen',
    title: 'Grundlagen',
    questions: [
      {
        id: 'regression',
        lesson: 'warum-testen',
        kind: 'Einfachauswahl',
        q: 'Welche Meldung beschreibt eine Regression?',
        options: [
          'Seit dem Release fehlt in der Mail die Bestellnummer.',
          'Der Export als PDF fehlt noch, er ist erst für März geplant.',
          'Der neue Filter stürzt seit seinem ersten Tag ab.',
          'Kunden wünschen sich eine Merkliste.',
        ],
        answer: [0],
        explain:
          'Eine Regression ist ein Fehler in etwas, das vorher funktioniert hat. Die Bestellnummer stand vor dem Release in der Mail. Verlockend ist der Filter, denn auch er ist kaputt. Er hat aber nie funktioniert, also ist es ein gewöhnlicher Fehler in neuem Code.',
      },
      {
        id: 'tsc-findet',
        lesson: 'testarten',
        kind: 'Mehrfachauswahl',
        q: 'Welche Fehler meldet `tsc --noEmit`, ohne dass ein Test läuft?',
        options: ['`shippingCost(\'4999\')`', '`order.totl` statt `order.total`', '`applyDiscount(10, 4999)` mit vertauschten Zahlen', '`total > 5000` statt `total >= 5000`'],
        answer: [0, 1],
        explain:
          'TypeScript kennt den Typ des Parameters und die Felder des Objekts. Die vertauschten Zahlen sind verlockend, weil der Aufruf so falsch aussieht. Beide sind aber vom Typ `number`, das passt. Auch `>` statt `>=` ist gültiger Code. Solche Fehler findet nur ein Test, der den Code ausführt.',
        measure: recorded(
          "error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.\nerror TS2551: Property 'totl' does not exist on type '{ id: string; total: number; }'. Did you mean 'total'?",
          'tsc --noEmit',
        ),
      },
      {
        id: 'kleinste-ebene',
        lesson: 'testarten',
        kind: 'Einfachauswahl',
        q: 'Der Link „Checkout“ im Warenkorb zeigt auf `/chekout`, die Seite gibt es nicht. Welche Prüfung findet das am ehesten?',
        options: [
          'Ein End-to-End-Test, der bis zur Kasse klickt',
          'Ein Unit-Test für die Summe im Warenkorb',
          '`tsc --noEmit` in der Pipeline',
          'Ein Integrationstest für `POST /api/orders`',
        ],
        answer: [0],
        explain:
          'Der Fehler liegt zwischen zwei Seiten. Nur ein Test, der den Link wirklich benutzt, stößt darauf. `tsc` ist verlockend, weil es viele Tippfehler findet. Eine Adresse ist hier aber ein gewöhnlicher Text, und jeder Text ist gültig.',
      },
      {
        id: 'vertauscht',
        lesson: 'erster-test',
        kind: 'Vorhersage',
        q: '`total` ist kaputt. Was meldet Vitest?',
        code: `function total(prices: number[]) {
  return prices.length;
}

test('adds all prices', () => {
  const sum = total([500, 700]);
  expect(1200).toBe(sum);
});`,
        options: ['`expected 1200 to be 2`', '`expected 2 to be 1200`', '`expected 1200 to be 1200`', 'Nichts, der Test ist grün.'],
        answer: [0],
        explain:
          'Hinter „expected“ steht immer der Wert aus `expect(…)`. Hier hat jemand die Seiten vertauscht, deshalb sieht 1200 wie das Ergebnis des Codes aus. `expected 2 to be 1200` käme mit `expect(sum).toBe(1200)`. Rot sind beide Fassungen, nur die Meldung führt hier in die Irre.',
        measure: recorded('× adds all prices\nAssertionError: expected 1200 to be 2'),
      },
      {
        id: 'teil-array',
        lesson: 'matcher',
        kind: 'Vorhersage',
        q: 'Wie endet dieser Test?',
        code: `const cart = {
  items: [
    { id: 1, name: 'Mug' },
    { id: 2, name: 'Poster' },
  ],
  total: 3298,
};

test('contains a mug', () => {
  expect(cart).toMatchObject({
    items: [{ name: 'Mug' }],
  });
});`,
        options: ['Rot, im Array fehlt ein Eintrag.', 'Rot, die Erwartung nennt `total` nicht.', 'Rot, die Erwartung nennt keine `id`.', 'Grün'],
        answer: [0],
        explain:
          '`toMatchObject` übersieht fehlende Felder, hier `total` und `id`. Bei Arrays muss die Anzahl trotzdem stimmen. „Grün“ ist verlockend, weil der Matcher nur Teile prüft. Passend wäre `expect(cart.items).toContainEqual({ id: 1, name: \'Mug\' })`.',
        measure: recorded("× contains a mug\nAssertionError: expected { …(2) } to match object { items: [ { name: 'Mug' } ] }"),
      },
      {
        id: 'server-id',
        lesson: 'matcher',
        kind: 'Mehrfachauswahl',
        q: 'Der Server vergibt die `id`, richtig wäre `{ id: 17, total: 4499 }`. Welche Prüfungen sind dann grün, bei falscher Summe aber rot?',
        options: [
          '`toEqual({ id: expect.any(Number), total: 4499 })`',
          '`toMatchObject({ total: 4499 })`',
          '`toEqual({ total: 4499 })`',
          '`toEqual({ id: expect.any(Number), total: expect.any(Number) })`',
        ],
        answer: [0, 1],
        explain:
          'Beide nennen die Summe genau und lassen die `id` offen. `toEqual({ total: 4499 })` ist auch bei der richtigen Bestellung rot, denn `toEqual` vergleicht das ganze Objekt. Mit zweimal `expect.any(Number)` geht jede Summe durch. Den Platzhalter nimmst du nur für Werte, die wirklich wechseln.',
      },
      {
        id: 'rechnet-nach',
        lesson: 'gute-tests',
        kind: 'Fehlersuche',
        q: 'Der Rabatt soll auf ganze Cent gerundet werden, der Code rundet immer ab. Warum ist der Test grün?',
        code: `function applyDiscount(total, percent) {
  const rest = total * (100 - percent);
  return Math.floor(rest / 100);
}

test('takes 15 percent off', () => {
  const rest = Math.floor(1995 * 0.85);
  expect(applyDiscount(1995, 15))
    .toBe(rest);
});`,
        options: [
          'Der Test macht denselben Fehler.',
          'Die Rechnung geht ohne Rest auf.',
          '`toBe` vergleicht nur ungefähr.',
          '`applyDiscount` läuft hier nicht.',
        ],
        answer: [0],
        explain:
          'Code und Test runden beide ab und kommen auf 1695. Richtig wären 1696, denn es bleiben 1695,75 Cent. „Ohne Rest“ wäre ein guter Verdacht, stimmt bei 1995 Cent aber nicht. Schreib den erwarteten Wert als feste Zahl in den Test.',
        measure: live(() => `1995 * 85 / 100 = ${(1995 * 85) / 100}\nMath.floor: ${Math.floor((1995 * 85) / 100)}\nMath.round: ${Math.round((1995 * 85) / 100)}`),
      },
    ],
  },
  {
    id: 'unit',
    title: 'Unit-Tests',
    questions: [
      {
        id: 'ticketpreise',
        lesson: 'testfaelle',
        kind: 'Einfachauswahl',
        q: 'Ein Ticket kostet bis einschließlich 12 Jahre 5 €, ab 65 Jahren 8 €, sonst 12 €. Welche Testwerte prüfen beide Seiten beider Grenzen?',
        options: ['12, 13, 64, 65', '11, 12, 65, 66', '0, 12, 65, 100', '6, 30, 70'],
        columns: true,
        answer: [0],
        explain:
          'Eine Grenze liegt zwischen 12 und 13, die andere zwischen 64 und 65. „11, 12, 65, 66“ sieht ähnlich aus, prüft aber von jeder Grenze nur eine Seite. Bekäme ein Kind mit 13 noch den Kinderpreis, bliebe dieser Test grün. „6, 30, 70“ trifft jede Klasse, aber keine Grenze.',
      },
      {
        id: 'drei-zeilen',
        lesson: 'testfaelle',
        kind: 'Vorhersage',
        q: '`shippingCost` arbeitet richtig: ab 5000 Cent kostenlos, sonst 499. Was zeigt Vitest?',
        code: `test.each([
  { total: 4999, expected: 499 },
  { total: 5000, expected: 499 },
  { total: 5001, expected: 0 },
])('$total', ({ total, expected }) => {
  expect(shippingCost(total))
    .toBe(expected);
});`,
        options: ['2 grün, 1 rot', '1 grün, 1 rot, 1 nicht gelaufen', '1 roten Test für die ganze Tabelle', '3 grün'],
        answer: [0],
        explain:
          'Jede Zeile wird ein eigener Test. Die mittlere Erwartung ist falsch, denn 5000 ist schon kostenlos. „1 nicht gelaufen“ wäre richtig, wenn die drei Prüfungen in einem gemeinsamen Test stünden. Dort beendet das erste rote `expect` den Rest.',
        measure: recorded('× 5000\nAssertionError: expected +0 to be 499\n\nTests  1 failed | 2 passed (3)'),
      },
      {
        id: 'spread-vorn',
        lesson: 'setup-testdaten',
        kind: 'Vorhersage',
        q: '`cartTotal` rechnet richtig. Was meldet Vitest?',
        code: `const createItem = (changes = {}) => ({
  ...changes,
  id: 1,
  name: 'Mug',
  price: 1299,
  quantity: 1,
});

test('multiplies by quantity', () => {
  const mugs =
    createItem({ quantity: 3 });
  expect(cartTotal([mugs])).toBe(3897);
});`,
        options: ['`expected 1299 to be 3897`', '`expected 3 to be 3897`', '`expected NaN to be 3897`', 'Nichts, der Test ist grün.'],
        answer: [0],
        explain:
          'Bei doppelten Feldern gewinnt das letzte. `...changes` steht oben, danach überschreibt die Vorgabe die Menge wieder mit 1. „Grün“ liest man leicht, weil der Aufruf richtig aussieht. In einer Factory-Funktion gehört der Spread ans Ende.',
        measure: recorded('× multiplies by quantity\nAssertionError: expected 1299 to be 3897'),
      },
      {
        id: 'sichtbar-im-test',
        lesson: 'setup-testdaten',
        kind: 'Mehrfachauswahl',
        q: 'Ein Test zeigt: Zwei Poster mit 10 Prozent Rabatt kosten 3598 Cent. Was gehört sichtbar in den Test und nicht in `beforeEach`?',
        options: ['Der Preis eines Posters', 'Die Menge 2', 'Der Rabatt von 10 Prozent', 'Eine gültige Adresse des Kunden'],
        answer: [0, 1, 2],
        explain:
          'Aus Preis, Menge und Rabatt ergeben sich die 3598 Cent. Ohne diese Werte versteht niemand die Erwartung. Die Adresse ist verlockend, weil die Bestellung sie braucht. Für das Ergebnis ist sie egal, sie passt in die Vorgaben einer Factory-Funktion.',
      },
      {
        id: 'then-return',
        lesson: 'async-testen',
        kind: 'Vorhersage',
        q: '`loadDiscount(\'SAVE10\')` liefert richtig 10. Wie endet der Test?',
        code: `test('loads the discount', () => {
  return loadDiscount('SAVE10')
    .then((percent) => {
      expect(percent).toBe(20);
    });
});`,
        options: ['Rot: `expected 10 to be 20`', 'Grün, denn `expect` steht in einem `then`', 'Grün, dazu ein „Unhandled Error“ am Ende', 'Rot nach 5 Sekunden Timeout'],
        answer: [0],
        explain:
          'Die Testfunktion gibt das Promise mit `return` zurück. Vitest wartet darauf, und die falsche Erwartung macht den Test rot. Ein `then` macht einen Test nur dann wirkungslos, wenn `return` oder `await` fehlt. Genau darauf musst du hier achten.',
        measure: recorded('× loads the discount\nAssertionError: expected 10 to be 20'),
      },
      {
        id: 'tothrow-async',
        lesson: 'async-testen',
        kind: 'Fehlersuche',
        q: '`loadDiscount` ist `async` und lehnt den Code richtig ab. Trotzdem ist der Test rot. Warum?',
        code: `test('rejects unknown codes', () => {
  expect(() => loadDiscount('NOPE'))
    .toThrow('unknown coupon');
});`,
        options: [
          'Der Aufruf wirft nicht, er gibt ein Promise zurück, das scheitert.',
          '`toThrow` nimmt nur Klassen wie `Error`, keinen Text.',
          'Die Pfeilfunktion muss weg: `expect(loadDiscount(\'NOPE\'))`.',
          'Der Text in `toThrow` muss die ganze Meldung sein.',
        ],
        answer: [0],
        explain:
          '`toThrow` ruft die Funktion auf und erwartet sofort einen Fehler. Eine `async`-Funktion wirft nie direkt, ihr Fehler steckt im Promise. Richtig ist `await expect(loadDiscount(\'NOPE\')).rejects.toThrow(\'unknown coupon\')`. Nur die Pfeilfunktion zu streichen reicht nicht, ohne `rejects` wartet niemand.',
        measure: recorded('× rejects unknown codes\nAssertionError: expected [Function] to throw an error'),
      },
      {
        id: 'uhr-und-timer',
        lesson: 'zeit-zufall',
        kind: 'Vorhersage',
        q: 'Was steht am Ende in `log`?',
        code: `vi.useFakeTimers();
const log: string[] = [];
setTimeout(() => log.push('A'), 1000);
setTimeout(() => log.push('B'), 500);

vi.advanceTimersByTime(700);
vi.setSystemTime(new Date('2030-01-01'));
log.push('C');
vi.advanceTimersByTime(300);`,
        options: ['B C A', 'B A C', 'A B C', 'B C'],
        columns: true,
        answer: [0],
        explain:
          'Nach 700 ms ist nur B fällig. `setSystemTime` verstellt das Datum, löst aber keinen Timer aus. Danach kommt C, und mit weiteren 300 ms sind die 1000 ms für A erreicht. „B A C“ passt zur Vorstellung, ein Sprung ins Jahr 2030 mache alles fällig.',
        measure: recorded('log: B C A'),
      },
      {
        id: 'zeitzone',
        lesson: 'zeit-zufall',
        kind: 'Vorhersage',
        q: 'Der Rechner steht in Berlin. Was gibt der Aufruf zurück?',
        code: `const d = new Date('2026-03-01T00:30Z');

d.toLocaleDateString('de-DE', {
  timeZone: 'America/New_York',
});`,
        options: ['28.2.2026', '1.3.2026', '29.2.2026', 'je nach Rechner'],
        columns: true,
        answer: [0],
        explain:
          'Um 0:30 Uhr UTC ist es in New York noch der Abend davor, und 2026 ist kein Schaltjahr. „1.3.2026“ steht im String und gilt für Berlin. Weil `timeZone` angegeben ist, spielt der Ort des Rechners keine Rolle. Ohne diese Angabe hinge das Ergebnis davon ab.',
        measure: live(() => new Date('2026-03-01T00:30Z').toLocaleDateString('de-DE', { timeZone: 'America/New_York' })),
      },
      {
        id: 'idee-unterwegs',
        lesson: 'tdd',
        kind: 'Einfachauswahl',
        q: 'Du arbeitest testgetrieben. Alle Tests sind grün, und du räumst gerade auf. Da fällt dir ein: Was passiert bei einer negativen Menge? Was tust du?',
        options: [
          'Den Fall auf die Testliste setzen und fertig aufräumen',
          'Die Prüfung gleich einbauen, die Datei ist ja offen',
          'Schnell einen roten Test schreiben und dabei weiter aufräumen',
          'Nichts, denn alle Tests sind grün',
        ],
        answer: [0],
        explain:
          'Aufräumen ändert den Aufbau, nicht das Verhalten. Die neue Regel bekommt später ihre eigene Runde mit einem roten Test. Sie gleich einzubauen spart scheinbar Zeit. Dann entsteht aber Verhalten ohne Test, und bei Rot weißt du nicht, welche Änderung schuld ist.',
      },
    ],
  },
  {
    id: 'doubles',
    title: 'Abhängigkeiten ersetzen',
    questions: [
      {
        id: 'keine-mail',
        lesson: 'test-doubles',
        kind: 'Mehrfachauswahl',
        q: 'Bei abgelehnter Zahlung darf keine Mail rausgehen. Mit welchem Ersatz für den Mailer wird der Test rot, wenn der Code sie trotzdem schickt?',
        options: [
          'Dummy: `send` wirft einen Fehler',
          'Spy: am Ende `not.toHaveBeenCalled()`',
          'Stub: `send` tut nichts, geprüft wird nur `\'declined\'`',
          'Fake: `send` legt Mails in ein Array, das niemand ansieht',
        ],
        answer: [0, 1],
        explain:
          'Der Dummy meldet sich schon beim Aufruf, der Spy bei der Prüfung am Ende. Stub und Fake nehmen die Mail still an. Beim Fake fehlt nur ein Schritt: Prüfst du, dass das Array leer ist, findet auch er den Fehler. Ein Ersatz allein beweist nichts.',
        measure: recorded('× Dummy\nError: must not be called\n× Spy\nAssertionError: expected "vi.fn()" to not be called at all, but actually been called 1 times\n✓ Stub\n✓ Fake'),
      },
      {
        id: 'save-all',
        lesson: 'test-doubles',
        kind: 'Einfachauswahl',
        q: 'Der Import ruft statt dreimal `save` jetzt einmal `saveAll` auf. Gespeichert wird dasselbe. Welche Prüfung bleibt grün?',
        options: [
          'Fake: `find` liefert danach alle drei Bestellungen',
          'Spy: `save` wurde dreimal aufgerufen',
          'Spy: `save` bekam die Bestellung A1',
          'Spy: Der letzte Aufruf von `save` bekam A3',
        ],
        answer: [0],
        explain:
          'Der Fake prüft den Zustand: Sind die Bestellungen da? Der Weg dorthin ist ihm egal. Die drei anderen hängen an der Methode `save` und werden rot, obwohl der Shop richtig arbeitet. „`save` bekam A1“ klingt locker, prüft aber auch den Aufruf.',
      },
      {
        id: 'spy-reset',
        lesson: 'mocks-vitest',
        kind: 'Vorhersage',
        q: 'Welche Werte haben `a`, `b` und `calls`?',
        code: `const shop = { tax: () => 19 };
const spy = vi.spyOn(shop, 'tax');
spy.mockReturnValue(7);

const a = shop.tax();
spy.mockReset();
const b = shop.tax();
const calls = spy.mock.calls.length;`,
        options: ['7, 19, 1', '7, 19, 0', '7, `undefined`, 1', '7, 7, 2'],
        columns: true,
        answer: [0],
        explain:
          '`mockReset` löscht Aufrufe und Antwort. Bei einem Spy läuft danach wieder die echte Methode, also 19. Beobachtet wird sie weiter, deshalb zählt der zweite Aufruf. `undefined` käme bei einem leeren `vi.fn()` heraus. Eine 0 gäbe es nach `mockRestore`, denn das beendet das Beobachten.',
        measure: recorded('a, b, calls: 7, 19, 1'),
      },
      {
        id: 'leerer-mock',
        lesson: 'mocks-vitest',
        kind: 'Vorhersage',
        q: '`toPay(total)` importiert `shippingCost` aus `./shipping` und addiert das Ergebnis zu `total`. Was meldet Vitest?',
        code: `vi.mock('./shipping', () => ({
  shippingCost: vi.fn(),
}));

test('adds shipping', () => {
  expect(toPay(2000)).toBe(2499);
});`,
        options: ['`expected NaN to be 2499`', '`expected 2000 to be 2499`', 'Nichts, der Test ist grün.', '`No "shippingCost" export is defined`'],
        answer: [0],
        explain:
          'Ein `vi.fn()` ohne Antwort gibt `undefined` zurück, und 2000 plus `undefined` ist `NaN`. Die 2000 kämen nur heraus, wenn der Mock 0 lieferte. Den Export gibt es, also passt die letzte Meldung nicht. Hier brauchst du gar keinen Mock: `shippingCost` rechnet nur und stört im Test nicht.',
        measure: recorded('× adds shipping\nAssertionError: expected NaN to be 2499'),
      },
      {
        id: 'huelle-tests',
        lesson: 'testbarer-code',
        kind: 'Mehrfachauswahl',
        q: '`amountDue(cart, percent)` rechnet nur. `checkoutTotal(deps)` lädt den Warenkorb, ruft `amountDue` auf und speichert. Welche Fälle testest du an `checkoutTotal`?',
        options: [
          'Das Laden scheitert, dann wird nichts gespeichert.',
          'Der berechnete Betrag landet im Speicher.',
          'Das Speichern scheitert, dann kommt ein Fehler.',
          'Ab genau 5000 Cent ist der Versand kostenlos, bei 4999 nicht.',
        ],
        answer: [0, 1, 2],
        explain:
          '`checkoutTotal` ist die dünne Hülle. Dort prüfst du die Verbindung und die Fehlerwege. Die Versandgrenze ist ein wichtiger Fall, gehört aber zum reinen Kern. Dort testest du sie ohne Ersatz. Noch einmal durch die Hülle kostet sie Aufbau und findet nichts Neues.',
      },
      {
        id: 'drei-handler',
        lesson: 'requests-msw',
        kind: 'Vorhersage',
        q: '`read()` lädt die Zahl mit `fetch` von `url`. Welche Werte haben `a` und `b`?',
        code: `const stock = (n: number) =>
  http.get(url, () =>
    HttpResponse.json(n));
const server = setupServer(stock(1));

// später im Test, der Server läuft:
server.use(stock(2));
server.use(stock(3));
const a = await read();
server.resetHandlers();
const b = await read();`,
        options: ['3 und 1', '3 und 2', '2 und 1', '1 und 1'],
        columns: true,
        answer: [0],
        explain:
          '`server.use` stellt den neuen Handler an den Anfang, und der erste passende antwortet. Zuletzt kam die 3. `resetHandlers` entfernt alle ergänzten Handler auf einmal, übrig bleibt der aus `setupServer`. „3 und 2“ käme heraus, wenn es nur den letzten Schritt zurücknähme.',
        measure: recorded('a, b: 3, 1', 'Vitest 5.1 und MSW 3'),
      },
      {
        id: 'fuenfhundert',
        lesson: 'requests-msw',
        kind: 'Fehlersuche',
        q: '`down` antwortet mit Status 500 und `{ error: \'down\' }`. Dann soll `loadStock` scheitern. Warum ist der Test rot?',
        code: `async function loadStock() {
  const response = await fetch(url);
  return (await response.json()).stock;
}

test('reports a 500', async () => {
  server.use(down); // 500 mit JSON
  await expect(loadStock())
    .rejects.toThrow();
});`,
        options: [
          '`loadStock` prüft `response.ok` nicht.',
          'MSW schickt bei 500 keinen Body.',
          'Vor `loadStock()` fehlt ein `await`.',
          '`toThrow` braucht hier eine Funktion.',
        ],
        answer: [0],
        explain:
          'Für `fetch` ist auch 500 eine Antwort, das Promise scheitert nicht. `loadStock` liest `stock`, das in dieser Antwort fehlt, und liefert `undefined`. Der Test hat also einen echten Fehler gefunden. Eine Funktion braucht nur das normale `toThrow`, hinter `rejects` steht das Promise selbst.',
        measure: recorded('× reports a 500\nAssertionError: promise resolved "undefined" instead of rejecting', 'Vitest 5.1 und MSW 3'),
      },
    ],
  },
  {
    id: 'oberflaeche',
    title: 'Oberfläche testen',
    short: 'Oberfläche',
    questions: [
      {
        id: 'sichtbar',
        lesson: 'dom-testen',
        kind: 'Mehrfachauswahl',
        q: 'Der Nutzer sieht den Text „Sale“ nicht. In welchen Fällen macht `toBeVisible()` den Test in jsdom rot?',
        options: [
          'Ein Elternelement hat das Attribut `hidden`.',
          'Der Absatz hat `style="visibility: hidden"`.',
          'Ein Banner liegt über dem Absatz.',
          'Der Absatz steht mit `left: -9999px` neben dem Bild.',
        ],
        answer: [0, 1],
        explain:
          '`toBeVisible` prüft DOM und CSS, auch bei den Eltern. jsdom berechnet kein Layout und weiß deshalb nicht, was wo liegt. Das Banner ist der Klassiker: Der Test ist grün, und im Browser kommt niemand an den Text. Dafür brauchst du einen echten Browser.',
        measure: recorded('× Elternelement mit hidden\n× visibility: hidden\n✓ Banner darüber\n✓ left: -9999px', 'Vitest 5.1 und jsdom'),
      },
      {
        id: 'zweimal-tab',
        lesson: 'elemente-bedienen',
        kind: 'Vorhersage',
        q: 'Welches Element hat danach den Fokus?',
        code: `document.body.innerHTML = \`
  <a href="/help">Help</a>
  <div onclick="save()">Save</div>
  <button disabled>Apply</button>
  <button>Checkout</button>\`;

const user = userEvent.setup();
await user.tab();
await user.tab();`,
        options: ['Checkout', 'Save', 'Apply', 'Help'],
        columns: true,
        answer: [0],
        explain:
          'Das erste Tab landet auf dem Link, das zweite auf „Checkout“. Ein `div` bekommt mit Tab keinen Fokus, auch nicht mit Klick-Handler. Der deaktivierte Knopf wird übersprungen. „Save“ ist verlockend, weil es mit der Maus wie ein Knopf funktioniert. Mit der Tastatur kommt man nicht hin.',
        measure: recorded('document.activeElement: Checkout', 'user-event und jsdom'),
      },
      {
        id: 'klick-ohne-await',
        lesson: 'elemente-bedienen',
        kind: 'Fehlersuche',
        q: 'Der Knopf zeigt nach einem Klick sofort „1“ statt „0“, im Browser klappt es. Der Test ist rot. Warum?',
        code: `test('counts up', async () => {
  mountCounter();
  const user = userEvent.setup();
  const button =
    screen.getByRole('button');
  user.click(button);
  expect(button).toHaveTextContent('1');
});`,
        options: [
          'Vor `user.click` fehlt `await`.',
          '`getByRole` braucht hier einen `name`.',
          '`toHaveTextContent` erwartet eine Zahl.',
          'jsdom löst keine Klicks aus.',
        ],
        answer: [0],
        explain:
          'Alle Methoden von `user` sind asynchron. Ohne `await` läuft die Prüfung, bevor der Klick ankommt, und der Knopf zeigt noch „0“. Ein `name` in der Suche ist eine gute Gewohnheit. Hier liegt es nicht daran, denn es gibt nur einen Knopf.',
        measure: recorded('× counts up\nExpected element to have text content:\n  1\nReceived:\n  0', 'Vitest 5.1 und jsdom'),
      },
      {
        id: 'ganzer-text',
        lesson: 'browser-mode',
        kind: 'Vorhersage',
        q: 'Auf der Seite steht `<p>Order 1001 confirmed</p>`. Du prüfst den Absatz mit `toHaveTextContent(\'confirmed\')`, einmal mit jest-dom in jsdom und einmal im Browser Mode. Was passiert?',
        options: ['jsdom grün, Browser Mode rot', 'jsdom rot, Browser Mode grün', 'Beide grün', 'Beide rot'],
        answer: [0],
        explain:
          'Der Matcher heißt gleich, arbeitet aber verschieden. In jest-dom reicht ein Teil des Textes, im Browser Mode muss der ganze Text passen. „Beide grün“ gilt nur, wenn du dort `toMatchTextContent` nimmst. Achte darauf, wenn du Tests von jsdom in den Browser verschiebst.',
        measure: recorded('✓ jsdom mit jest-dom\n× Browser Mode in Chromium\nExpected element to have text content:\n  confirmed\nReceived:\n  Order 1001 confirmed'),
      },
      {
        id: 'umbenannt',
        lesson: 'snapshots',
        kind: 'Vorhersage',
        q: 'Du benennst einen Test mit `toMatchSnapshot()` um und startest ihn nicht mehr. Die Snapshot-Datei bleibt, wie sie ist. Was passiert in der CI?',
        options: [
          'Rot, zum neuen Namen gibt es keinen Snapshot.',
          'Grün, denn die Ausgabe ist gleich geblieben.',
          'Grün, die CI legt den Snapshot neu an.',
          'Der Test wird übersprungen.',
        ],
        answer: [0],
        explain:
          'Ein Eintrag gehört zum Namen des Tests. Unter dem neuen Namen fehlt er, und der alte ist übrig. Beides macht den Lauf in der CI rot. „Legt ihn neu an“ stimmt nur auf deinem Rechner. Starte den Test dort mit `-u` und committe die Datei mit.',
        measure: recorded('Error: Obsolete snapshots found when no snapshot update is expected.\n· formats the receipt 1\n\n× prints the receipt\nError: Snapshot `prints the receipt 1` mismatched', 'Vitest 5.1 und CI=1'),
      },
      {
        id: 'guter-snapshot',
        lesson: 'snapshots',
        kind: 'Einfachauswahl',
        q: 'Für welche Prüfung passt ein Snapshot am besten?',
        options: [
          'Vier Zeilen CSV aus drei festen Bestellungen',
          'Das ganze HTML der Kasse',
          'Den Versandpreis bei genau 5000 Cent',
          'Eine Antwort mit Uhrzeit und zufälliger Nummer',
        ],
        answer: [0],
        explain:
          'Ein Snapshot passt für kleine, stabile Ausgaben, die man im Review ganz lesen kann. Das HTML der Kasse ist verlockend, weil ein Aufruf alles festhält. Es wird aber bei jeder neuen Klasse rot, und niemand liest den Diff. Für einen einzelnen Wert sagt `toBe(0)` mehr.',
      },
      {
        id: 'axe-uebersieht',
        lesson: 'a11y-automatisch',
        kind: 'Mehrfachauswahl',
        q: 'Welche Fehler übersieht axe, auch im echten Browser?',
        options: [
          'Das Telefonfeld hat `aria-label="Email"`.',
          '„Apply“ ist ein `div` mit Klick-Handler.',
          'Dem Produktbild fehlt das Attribut `alt`.',
          'Der Hinweis ist hellgrau auf weißem Grund.',
        ],
        answer: [0, 1],
        explain:
          'axe sieht, dass ein Name da ist, aber nicht, dass er falsch ist. Ein `div` mit Handler hält es für Text. Fehlendes `alt` und zu schwacher Kontrast sind feste Regeln, die findet es. Den Kontrast hat man als Lücke im Kopf, das gilt aber nur in jsdom.',
        measure: recorded('✓ aria-label="Email" am Telefonfeld\n✓ div mit Klick-Handler\n× Bild ohne alt\n+   "image-alt",\n× hellgrauer Text\n+   "color-contrast",', 'Playwright 1.66 und axe'),
      },
      {
        id: 'aria-luecke',
        lesson: 'a11y-automatisch',
        kind: 'Vorhersage',
        q: 'Playwright vergleicht diese Seite mit der Vorlage darunter. Wie endet der Test?',
        code: `<h1>Your cart</h1>
<p>2 items</p>
<button>Remove</button>
<button>Checkout</button>

- heading "Your cart"
- button "Checkout"`,
        options: ['Grün', 'Rot, der Knopf „Remove“ fehlt in der Vorlage.', 'Rot, der Absatz fehlt in der Vorlage.', 'Rot, das `h1` braucht `[level=1]`.'],
        answer: [0],
        explain:
          'Ein ARIA-Snapshot muss nicht vollständig sein. Er prüft die Zeilen, die du nennst, und ihre Reihenfolge. Rot mit „Remove“ erwartet man von gewöhnlichen Snapshots, dort zählt jedes Zeichen. Die Kehrseite: Verschwindet „Remove“ von der Seite, bleibt dieser Test auch grün.',
        measure: recorded('✓ Vorlage ohne Absatz und Remove', 'Playwright 1.66'),
      },
    ],
  },
  {
    id: 'zusammenspiel',
    title: 'API und Verträge',
    questions: [
      {
        id: 'truncate-parallel',
        lesson: 'integrationstests',
        kind: 'Mehrfachauswahl',
        q: 'Zwei Testdateien laufen parallel gegen dieselbe Datenbank. Beide leeren in `beforeEach` die Tabelle `orders`. Manchmal fehlt eine gerade gespeicherte Bestellung. Was behebt die Ursache?',
        options: [
          'Jeder Prozess bekommt eine eigene Datenbank.',
          'Statt zu leeren arbeitet jeder Test mit eigenen IDs.',
          'Das Leeren wandert von `beforeEach` in `afterEach`.',
          'Vitest wiederholt rote Tests bis zu zweimal.',
        ],
        answer: [0, 1],
        explain:
          'Die eine Datei löscht der anderen die Daten weg. Eigene Datenbanken oder eigene IDs trennen beide. Das Leeren nach `afterEach` zu verschieben ändert nur den Zeitpunkt, die Nachbardatei trifft es trotzdem. Wiederholen versteckt das Problem.',
      },
      {
        id: 'doppelte-nummer',
        lesson: 'integrationstests',
        kind: 'Vorhersage',
        q: '`db` ist ein echtes Postgres im Test. Was passiert in der letzten Zeile?',
        code: `await db.exec(\`CREATE TABLE orders (
  id text PRIMARY KEY,
  total integer NOT NULL)\`);
const save = (id: string, sum: number) =>
  db.query('INSERT INTO orders ' +
    'VALUES ($1, $2)', [id, sum]);

await save('A1', 4499);
await save('A1', 1299);`,
        options: [
          'Postgres lehnt ab, die 4499 bleiben stehen.',
          'Die 1299 überschreiben die 4499.',
          'Danach gibt es zwei Zeilen mit A1.',
          'Postgres lässt die zweite Zeile still weg.',
        ],
        answer: [0],
        explain:
          'Der Primärschlüssel erlaubt jede `id` nur einmal. Postgres antwortet mit dem Fehler `23505`, und die API kann daraus den Status 409 machen. Überschreiben würde ein Fake mit einer `Map`. Deshalb findet diesen Fall nur ein Test mit echter Datenbank.',
        measure: recorded('code: 23505\nduplicate key value violates unique constraint "orders_pkey"\nrows: [ { id: \'A1\', total: 4499 } ]', 'PGlite'),
      },
      {
        id: 'schema-rest',
        lesson: 'contract-tests',
        kind: 'Vorhersage',
        q: 'Was steht in `item`?',
        code: `const Item = z.object({
  id: z.number(),
  price: z.number(),
});
const answer =
  { id: 1, price: 1299, stock: 4 };

const item = Item.parse(answer);`,
        options: ['`{ id: 1, price: 1299 }`', '`{ id: 1, price: 1299, stock: 4 }`', 'Nichts, `parse` wirft wegen `stock`.', '`{ success: true, data: … }`'],
        answer: [0],
        explain:
          '`z.object` stört sich nicht an unbekannten Feldern und lässt sie im Ergebnis weg. Ein neues Feld im Backend bricht das Frontend also nicht. Werfen würde `z.strictObject`. Ein Objekt mit `success` liefert `safeParse`, nicht `parse`.',
        measure: recorded('item: { id: 1, price: 1299 }', 'zod 4'),
      },
      {
        id: 'pflichtfeld',
        lesson: 'contract-tests',
        kind: 'Mehrfachauswahl',
        q: 'Ein altes Frontend schickt beim Bestellen `items` und `email`. Welche Änderungen am Backend brechen es?',
        options: ['`phone` ist jetzt ein Pflichtfeld.', '`email` heißt jetzt `contact`.', 'Ein freiwilliges Feld `note` kommt dazu.', '`items` darf jetzt auch leer sein.'],
        answer: [0, 1],
        explain:
          'Beim Request zählt, was das alte Frontend schickt. Fehlt ein Pflichtfeld oder heißt es anders, lehnt das Backend ab. Das neue Feld `note` wirkt verdächtig, ist aber freiwillig. Bei einer Antwort wäre es umgekehrt: Dort darf etwas dazukommen, aber nichts wegfallen.',
      },
    ],
  },
  {
    id: 'e2e',
    title: 'End-to-End mit Playwright',
    short: 'End-to-End',
    questions: [
      {
        id: 'alter-server',
        lesson: 'playwright-start',
        kind: 'Fehlersuche',
        q: 'Du hast die Überschrift im Shop geändert. In einem alten Terminal läuft noch der Shop von gestern auf demselben Port. Der Test findet lokal nur die alte Überschrift. Warum?',
        code: `webServer: {
  command: 'npm start',
  url: 'http://127.0.0.1:3000',
  reuseExistingServer: !process.env.CI,
},`,
        options: [
          'Playwright benutzt den Server, der schon läuft.',
          'Der Browser-Kontext hat die alte Seite gespeichert.',
          '`webServer` startet erst nach dem ersten Test.',
          'Ohne `baseURL` lädt Playwright eine Kopie.',
        ],
        answer: [0],
        explain:
          'Lokal ist `reuseExistingServer` hier `true`. Antwortet die Adresse schon, startet Playwright deinen neuen Stand gar nicht. Der gespeicherte Kontext ist verlockend, aber jeder Test beginnt mit einem leeren. In der CI steht `false`, dort würde der belegte Port sofort als Fehler gemeldet.',
        measure: recorded('Expected: "New shop"\nReceived: "Old shop"', 'Playwright 1.66'),
      },
      {
        id: 'text-ganz-oder-teil',
        lesson: 'locators-warten',
        kind: 'Mehrfachauswahl',
        q: 'Der Locator `status` zeigt auf `<p>Order 1001 confirmed</p>`. Welche Prüfungen sind in Playwright grün?',
        code: `await expect(status) …`,
        options: ['`.toHaveText(\'Order 1001 confirmed\')`', '`.toContainText(\'confirmed\')`', '`.toHaveText(\'confirmed\')`', '`.toHaveText(\'1001\')`'],
        answer: [0, 1],
        explain:
          '`toHaveText` verlangt mit einem String den ganzen Text, `toContainText` nur einen Teil. `.toHaveText(\'confirmed\')` ist verlockend, weil der Matcher `toHaveTextContent` aus jest-dom so arbeitet. Hier wartet Playwright bis zum Ende der Zeit und wird dann rot.',
        measure: recorded("✓ toHaveText('Order 1001 confirmed')\n✓ toContainText('confirmed')\n× toHaveText('confirmed')\n× toHaveText('1001')\n  Received: \"Order 1001 confirmed\"", 'Playwright 1.66'),
      },
      {
        id: 'name-teil',
        lesson: 'locators-warten',
        kind: 'Vorhersage',
        q: 'Auf der Seite stehen diese zwei Knöpfe. Was macht Playwright?',
        code: `<button>Add</button>
<button>Add to cart</button>

await page.getByRole('button',
  { name: 'Add' }).click();`,
        options: ['Es bricht ab, weil zwei Knöpfe passen.', 'Es klickt auf „Add“.', 'Es klickt auf beide Knöpfe.', 'Es wartet 30 Sekunden auf einen Knopf.'],
        answer: [0],
        explain:
          'In Playwright reicht bei `name` ein Teil des Namens, also passen beide. Playwright rät nicht und meldet `strict mode violation`. „Es klickt auf Add“ stimmt in Testing Library, dort muss der ganze Name passen. Hier hilft `exact: true`.',
        measure: recorded("Error: locator.click: Error: strict mode violation: getByRole('button', { name: 'Add' }) resolved to 2 elements", 'Playwright 1.66'),
      },
      {
        id: 'route-zu-spaet',
        lesson: 'e2e-struktur',
        kind: 'Fehlersuche',
        q: 'Die Kasse lädt beim Öffnen die Summe von `/api/cart`. In `cart` stehen €99.00, die Seite zeigt aber die Summe vom Server. Warum?',
        code: `await page.goto('/checkout');
await page.route('**/api/cart', (r) =>
  r.fulfill({ json: cart }));

await expect(page.getByText('€99.00'))
  .toBeVisible();`,
        options: [
          'Die Regel kommt zu spät für diesen Request.',
          '`page.route` ersetzt nur Requests mit `POST`.',
          '`r.fulfill` braucht zwingend einen `status`.',
          '`toBeVisible` wartet nicht auf Requests.',
        ],
        answer: [0],
        explain:
          '`goto` öffnet die Seite, und die schickt den Request sofort los. `page.route` fängt nur ab, was danach kommt. Die Regel gehört also vor `goto`. `toBeVisible` ist unschuldig: Es sucht wiederholt, nur erscheint der Text nie.',
        measure: recorded('× Regel nach goto\nError: element(s) not found\n✓ Regel vor goto', 'Playwright 1.66'),
      },
      {
        id: 'anderes-konto',
        lesson: 'e2e-struktur',
        kind: 'Mehrfachauswahl',
        q: 'Ein Setup-Projekt meldet `kim` an, alle Tests starten mit dieser Anmeldung. Welche Tests brauchen trotzdem einen anderen Start?',
        options: [
          '„Sign out“ beendet die Sitzung.',
          'Die Loginseite meldet ein falsches Passwort.',
          'Die Kontoseite zeigt die Überschrift „Your orders“.',
          'Die Startseite zeigt drei Produkte.',
        ],
        answer: [0, 1],
        explain:
          'Abmelden kann auf dem Server die Sitzung beenden, die sich alle teilen. Der Test braucht eine eigene Anmeldung. Die Loginseite testest du als Gast, also mit leerem `storageState`. Die Kontoseite ist verlockend, weil sie am Konto hängt. Hier wird aber nur gelesen, und die Überschrift ist immer da.',
      },
      {
        id: 'trace-abbruch',
        lesson: 'flaky-tests',
        kind: 'Einfachauswahl',
        q: 'Ein Test klickt auf „Add to cart“ und ruft sofort `page.goto(\'/cart\')` auf. Manchmal ist der Warenkorb leer. Der Trace zeigt, dass `POST /api/cart` abgebrochen wurde. Welche Änderung behebt die Ursache?',
        options: [
          'Vor `goto` auf den Text „Added to cart“ warten',
          'Vor `goto` eine Pause von 500 ms einbauen',
          'In der Config `retries: 2` für die CI setzen',
          'Die Tests mit `--workers=1` starten',
        ],
        answer: [0],
        explain:
          'Der Seitenwechsel bricht die laufende Anfrage ab. „Added to cart“ erscheint erst, wenn der Server geantwortet hat. Die Pause klappt meistens und fällt aus, sobald der Server langsamer ist. Mit einer gebremsten Anfrage zeigt sich das bei jedem Lauf.',
        measure: recorded('Anfrage um 700 ms gebremst:\n× goto sofort\nPOST /api/cart net::ERR_ABORTED\n× 500 ms Pause\n✓ erst Added to cart', 'Playwright 1.66'),
      },
      {
        id: 'retries-produkt',
        lesson: 'flaky-tests',
        kind: 'Richtig oder falsch',
        q: 'Ein Test ist im ersten Versuch rot und mit `retries` grün. Trotzdem kann der Fehler im Shop stecken und nicht im Test.',
        options: TRUE_FALSE,
        answer: [0],
        explain:
          'Richtig. Auch ein Produkt kann nur manchmal kaputt sein, etwa wenn zwei Antworten in falscher Reihenfolge ankommen. Der Nutzer hat dann keinen zweiten Versuch. Wer jeden flaky Test für ein Testproblem hält, übersieht solche Fehler. Such die Ursache, bevor du wiederholst.',
      },
    ],
  },
  {
    id: 'coverage',
    title: 'Coverage und Mutation',
    questions: [
      {
        id: 'zweige',
        lesson: 'coverage',
        kind: 'Vorhersage',
        q: 'Es gibt nur einen Test: `expect(fee(6000, true)).toBe(900)`. Was zeigt der Bericht für Zeilen und Zweige?',
        code: `export function fee(
  total: number, express: boolean,
) {
  let cost = total >= 5000 ? 0 : 499;
  if (express) cost += 900;
  return cost;
}`,
        options: ['100 % und 50 %', '100 % und 100 %', '100 % und 75 %', '67 % und 50 %'],
        columns: true,
        answer: [0],
        explain:
          'Alle Zeilen laufen. Es gibt aber vier Zweige: zwei am `? :` und zwei am `if`. Der Test geht je einen. „75 %“ kommt heraus, wenn man beim `if` ohne `else` nur einen Weg zählt. Auch das Überspringen ist ein Zweig.',
        measure: recorded('Branches     : 50% ( 2/4 )\nFunctions    : 100% ( 1/1 )\nLines        : 100% ( 3/3 )', 'Vitest 5.1 und --coverage'),
      },
      {
        id: 'negative-grenze',
        lesson: 'coverage',
        kind: 'Einfachauswahl',
        q: 'Was bedeutet die Zeile mit `branches`?',
        code: `coverage: {
  thresholds: {
    lines: 80,
    branches: -5,
  },
},`,
        options: [
          'Mehr als 5 offene Zweige machen den Lauf rot.',
          'Die Zweige dürfen 5 % unter den Zeilen liegen.',
          'Pro Lauf dürfen die Zweige um 5 % fallen.',
          'Zweige zählen in diesem Projekt nicht mit.',
        ],
        answer: [0],
        explain:
          'Eine positive Zahl ist ein Mindestwert in Prozent, eine negative eine Höchstzahl offener Stellen. Vitest vergleicht dabei weder mit dem letzten Lauf noch mit den Zeilen. Der Vorteil: Löschst du gut getesteten Code, wird die negative Grenze nicht rot.',
        measure: recorded('Code mit 2 offenen Zweigen\n\nbranches: -1\nERROR: Uncovered branches (2) exceed global threshold (1)\n\nbranches: -2\n(keine Meldung)', 'Vitest 5.1 und --coverage'),
      },
      {
        id: 'und-oder',
        lesson: 'mutation-property',
        kind: 'Vorhersage',
        q: 'Stryker macht aus `&&` ein `||`. Mit welchem Testfall tötest du den Mutanten?',
        code: `function canReturn(
  days: number, opened: boolean,
) {
  return days <= 14 && !opened;
}
// Mutant: days <= 14 || !opened`,
        options: ['`canReturn(20, false)`', '`canReturn(10, false)`', '`canReturn(14, false)`', '`canReturn(20, true)`'],
        answer: [0],
        explain:
          'Original und Mutant müssen verschiedene Ergebnisse liefern. Das geht nur, wenn genau eine der beiden Bedingungen stimmt. `canReturn(14, false)` sieht als Grenzwert gut aus. Dort stimmen aber beide, und `&&` und `||` ergeben dasselbe.',
        measure: live(() => {
          const original = (days: number, opened: boolean) => days <= 14 && !opened;
          const mutant = (days: number, opened: boolean) => days <= 14 || !opened;
          const cases: [number, boolean][] = [[20, false], [10, false], [14, false], [20, true]];
          return ['Testfall: Original / Mutant', ...cases.map(([d, o]) => `${d}, ${o}: ${original(d, o)} / ${mutant(d, o)}`)].join('\n');
        }),
      },
      {
        id: 'gleichwertig',
        lesson: 'mutation-property',
        kind: 'Einfachauswahl',
        q: 'Der Mutant überlebt, obwohl du 9, 10 und 11 testest. Was folgt daraus?',
        code: `function limit(count: number) {
  if (count > 10) count = 10;
  return count;
}
// Mutant: count >= 10`,
        options: [
          'Nichts, er ist gleichwertig: Kein Test kann ihn töten.',
          'Es fehlt ein Testfall mit 10,5.',
          'Der Test mit 10 prüft das Ergebnis nicht genau genug.',
          'Stryker hat die Testdatei nicht gefunden.',
        ],
        answer: [0],
        explain:
          'Der Unterschied betrifft nur die 10. Dort setzt der Mutant 10 auf 10, das Ergebnis bleibt gleich. Einen schwachen Test zu vermuten ist meistens richtig, deshalb prüfst du es zuerst. Mit `Math.min(count, 10)` gibt es den Vergleich gar nicht mehr.',
        measure: live(() => {
          const original = (n: number) => (n > 10 ? 10 : n);
          const mutant = (n: number) => (n >= 10 ? 10 : n);
          return ['Wert: Original / Mutant', ...[9, 10, 10.5, 11].map((n) => `${n}: ${original(n)} / ${mutant(n)}`)].join('\n');
        }),
      },
      {
        id: 'sortieren',
        lesson: 'mutation-property',
        kind: 'Mehrfachauswahl',
        q: '`sortByPrice` sortiert eine beliebige Liste von Preisen aufsteigend. Welche Eigenschaften gelten für jede Liste?',
        options: [
          'Das Ergebnis hat so viele Einträge wie die Liste.',
          'Kein Preis ist kleiner als der davor.',
          'Die Reihenfolge ist danach immer eine andere.',
          'Der erste Eintrag der Liste bleibt vorne.',
        ],
        answer: [0, 1],
        explain:
          'Die erste Eigenschaft findet verlorene Einträge, die zweite eine falsche Reihenfolge. „Immer eine andere“ klingt nach Sortieren, stimmt aber nicht für eine Liste, die schon sortiert ist. fast-check findet das Gegenbeispiel schnell. Der erste Eintrag bleibt nur vorne, wenn er der kleinste ist.',
        measure: recorded('✓ gleich viele Einträge\n✓ nie kleiner als der davor\n× immer eine andere Reihenfolge\n× erster bleibt vorne\n  Counterexample: [[1,0]]', 'Vitest 5.1 und fast-check 5'),
      },
      {
        id: 'hundert-laeufe',
        lesson: 'mutation-property',
        kind: 'Richtig oder falsch',
        q: 'Eine Eigenschaft prüft `shippingCost` mit 100 zufälligen Beträgen von 0 bis 100000. Damit ist der Testfall mit genau 5000 überflüssig.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Genau 5000 ist einer von rund hunderttausend Werten, und fast-check kennt die Grenze aus deinem Code nicht. Die 100 Läufe wirken gründlich, treffen diesen Wert aber fast nie. Eigenschaften ergänzen die Grenzwerte, sie ersetzen sie nicht.',
        measure: recorded('Code mit > statt >=\n300 Startwerte, je 100 Läufe\nFehler gefunden: 0-mal', 'fast-check 5'),
      },
    ],
  },
  {
    id: 'alltag',
    title: 'CI, alter Code und Strategie',
    short: 'CI und Strategie',
    questions: [
      {
        id: 'lock-datei',
        lesson: 'tests-in-ci',
        kind: 'Vorhersage',
        q: 'Jemand trägt in `package.json` von Hand eine neuere Version ein und committet nur diese Datei. Was macht `npm ci` in der Pipeline?',
        options: [
          'Es bricht ab, weil beide Dateien nicht zusammenpassen.',
          'Es passt `package-lock.json` an und läuft weiter.',
          'Es installiert die alte Version aus der Lock-Datei.',
          'Es installiert die neueste Version des Pakets.',
        ],
        answer: [0],
        explain:
          '`npm ci` installiert genau das, was in `package-lock.json` steht. Passt die Datei nicht zur `package.json`, ist Schluss. Anpassen würde sie `npm install`, und die CI testete dann vielleicht andere Versionen als du. Der Abbruch schützt dich also. Committe beide Dateien zusammen.',
      },
      {
        id: 'grosse-datei',
        lesson: 'tests-in-ci',
        kind: 'Einfachauswahl',
        q: 'Vitest läuft mit `--shard` auf vier Maschinen. Drei sind schnell fertig, die vierte arbeitet lange an einer riesigen Testdatei. Was hilft?',
        options: [
          'Die riesige Testdatei in mehrere aufteilen',
          'Acht statt vier Maschinen nehmen',
          '`fullyParallel: true` in die Vitest-Config schreiben',
          'Den Reporter `blob` einschalten',
        ],
        answer: [0],
        explain:
          'Fertig ist der Lauf erst mit der langsamsten Maschine. Vitest verteilt ganze Dateien, die riesige bleibt also auch bei acht Maschinen auf einer. `fullyParallel` ist verlockend, gehört aber zu Playwright. `blob` sammelt nur Rohdaten für einen gemeinsamen Bericht.',
      },
      {
        id: 'punkte',
        lesson: 'legacy-code',
        kind: 'Vorhersage',
        q: 'Du sicherst alten Code ab und hältst fest, was er heute tut. Welcher Wert kommt in den Test?',
        code: `function points(total, vip) {
  let p = Math.floor(total / 100);
  if (vip) p = p * 2;
  if (p > 50) p = 50;
  if (total < 1000) p = 0;
  return vip ? p + 5 : p;
}

points(900, true);`,
        options: ['5', '0', '18', '23'],
        columns: true,
        answer: [0],
        explain:
          'Aus 9 Punkten werden 18, dann 0, weil der Betrag unter 1000 liegt. Zum Schluss kommen 5 dazu. Eine 0 klingt sinnvoller, denn unter 10 € soll es wohl nichts geben. Ein Characterization Test hält trotzdem die 5 fest. Ob das ein Fehler ist, fragst du danach.',
        measure: live(() => {
          const points = (total: number, vip: boolean) => {
            let p = Math.floor(total / 100);
            if (vip) p = p * 2;
            if (p > 50) p = 50;
            if (total < 1000) p = 0;
            return vip ? p + 5 : p;
          };
          return `points(900, true) = ${points(900, true)}`;
        }),
      },
      {
        id: 'umbau-diff',
        lesson: 'legacy-code',
        kind: 'Einfachauswahl',
        q: 'Ein Commit heißt „Nur umgebaut, gleiches Verhalten“. Im Diff ändert sich auch eine Erwartung von 1000 auf 995. Was sagst du im Review?',
        options: [
          'Das ändert Verhalten und gehört in einen eigenen Commit.',
          'Passt so, nach einem Umbau zieht man die Tests nach.',
          'Den Test löschen, er hängt zu sehr am alten Aufbau.',
          'Die Erwartung durch `toBeGreaterThan(0)` ersetzen.',
        ],
        answer: [0],
        explain:
          'Bei einem reinen Umbau bleiben alle Erwartungen stehen. Ändert sich eine, liefert der Code etwas anderes. „Tests nachziehen“ klingt vernünftig, so rutscht aber jeder Fehler durch. Entweder ist die 995 ein Versehen, oder sie ist gewollt und bekommt einen eigenen Commit.',
      },
      {
        id: 'risiko',
        lesson: 'teststrategie',
        kind: 'Einfachauswahl',
        q: 'Das Team hat von 1 bis 3 geschätzt. Du schaffst vor dem Release zwei Teile. Welche?',
        code: `Teil         Schaden  Wahrsch.
Rabatte         3        3
Auszahlung      3        1
Sortierung      1        3
Impressum       1        1`,
        options: ['Rabatte und Auszahlung', 'Rabatte und Sortierung', 'Auszahlung und Sortierung', 'Impressum und Sortierung'],
        answer: [0],
        explain:
          'Rabatte haben mit 9 das höchste Risiko. Auszahlung und Sortierung kommen beide auf 3, und Fehler in der Sortierung sind sogar häufiger. Eine falsche Auszahlung kostet aber viel mehr. Bei Gleichstand entscheidet der Schaden: Großer Schaden braucht mindestens einen Test.',
      },
      {
        id: 'bewusst-nicht',
        lesson: 'teststrategie',
        kind: 'Mehrfachauswahl',
        q: 'Ihr testet das Skript für den Jahresexport bewusst nicht. Was gehört dazu in die Teststrategie?',
        options: ['Der Grund für die Entscheidung', 'Wann ihr neu entscheidet', 'Ein leerer Test, damit der Bericht vollständig ist', 'Eine Coverage von 100 % als Ausgleich an anderer Stelle'],
        answer: [0, 1],
        explain:
          'Ohne Grund sieht die Lücke später wie ein Versehen aus. Mit einem Anlass, etwa „sobald Kunden den Export selbst starten“, prüft ihr die Entscheidung rechtzeitig. Der leere Test ist schlimmer als keiner: Er ist immer grün und täuscht Sicherheit vor.',
      },
    ],
  },
  {
    id: 'review',
    title: 'Review und Interview',
    questions: [
      {
        id: 'wenn-da',
        lesson: 'interviewvorbereitung',
        kind: 'Vorhersage',
        q: '`findOrder` ist kaputt und liefert immer `undefined`. Wie endet der Test?',
        code: `test('keeps the total', () => {
  const order = findOrder('A1');
  if (order) {
    expect(order.total).toBe(4499);
  }
});`,
        options: ['Grün, ohne etwas zu prüfen', 'Rot: `expected undefined to be 4499`', 'Rot mit einem `TypeError`', 'Vitest überspringt den Test.'],
        answer: [0],
        explain:
          'Ohne Bestellung läuft das `if` nicht, und damit auch keine Prüfung. Einen `TypeError` gäbe es, wenn das `if` fehlte, und der wäre hier hilfreich. Prüfe direkt mit `expect(findOrder(\'A1\')).toMatchObject({ total: 4499 })`. Dann ist der Test rot, wenn nichts gefunden wird.',
        measure: recorded('✓ keeps the total\n\nTests  1 passed (1)'),
      },
      {
        id: 'menge',
        lesson: 'interviewvorbereitung',
        kind: 'Mehrfachauswahl',
        q: '`cartTotal` vergisst die Menge und addiert nur die Preise. Welche Testfälle werden rot?',
        options: ['2 × 899, erwartet 1798', '1 × 1299 und 3 × 899, erwartet 3996', '1 × 1299, erwartet 1299', 'Leerer Warenkorb, erwartet 0'],
        answer: [0, 1],
        explain:
          'Rot wird ein Test nur, wenn die Menge das Ergebnis ändert. Bei Menge 1 kommt mit und ohne Fehler 1299 heraus, trotzdem steht dieser Fall in vielen Tests. Der leere Warenkorb ist ein wichtiger Fall, findet aber einen anderen Fehler.',
        measure: live(() => {
          const broken = (items: [number, number][]) => items.reduce((sum, [price]) => sum + price, 0);
          return [
            `2 × 899: ${broken([[899, 2]])}`,
            `1 × 1299 und 3 × 899: ${broken([[1299, 1], [899, 3]])}`,
            `1 × 1299: ${broken([[1299, 1]])}`,
            `leer: ${broken([])}`,
          ].join('\n');
        }),
      },
      {
        id: 'beweist-aenderung',
        lesson: 'teststrategie',
        kind: 'Einfachauswahl',
        q: 'Ein Pull Request ändert `applyDiscount`: Bisher wurde abgerundet, jetzt wird auf ganze Cent gerundet. Welcher Testfall beweist die Änderung?',
        options: ['1299 Cent, 50 %, erwartet 650', '1999 Cent, 10 %, erwartet 1799', '5000 Cent, 10 %, erwartet 4500', '1299 Cent, 0 %, erwartet 1299'],
        answer: [0],
        explain:
          'Der Test muss ohne die Änderung rot sein. Die Hälfte von 1299 ist 649,5, bisher kam 649 heraus. Bei 1999 Cent bleiben 1799,1, das sieht nach Runden aus. Abrunden und Runden ergeben dort aber dasselbe, der Test wäre schon vorher grün gewesen.',
        measure: live(() =>
          ['Fall: bisher / jetzt', ...([[1299, 50], [1999, 10], [5000, 10], [1299, 0]] as const).map(([t, p]) => {
            const rest = (t * (100 - p)) / 100;
            return `${t}, ${p} %: ${Math.floor(rest)} / ${Math.round(rest)}`;
          })].join('\n'),
        ),
      },
    ],
  },
];

/** Plätze bei mehreren richtigen Antworten, damit sie nicht immer nebeneinander stehen */
const SPREAD = [
  [0, 2, 3, 1],
  [1, 3, 0, 2],
  [2, 3, 1, 0],
  [0, 3, 1, 2],
  [3, 1, 0, 2],
];

/**
 * Im Quelltext steht die richtige Antwort meist zuerst. Für die Anzeige wird jede Liste fest
 * (nicht zufällig, also gleich auf Server und Client) umgeordnet, damit die Position nichts verrät.
 * Richtig oder falsch behält seine Reihenfolge.
 */
function arrange(q: Question): Question {
  const index = ORDER.indexOf(q.id);
  if (q.options === TRUE_FALSE) return q;
  const n = q.options.length;
  const places = q.answer.length > 1 && n === 4 ? SPREAD[MULTIPLE.indexOf(q.id) % SPREAD.length] : null;
  const to = (i: number) => (places ? places[i] : (i + index * 3 + 1) % n);
  const options: string[] = new Array(n);
  q.options.forEach((opt, i) => {
    options[to(i)] = opt;
  });
  return { ...q, options, answer: q.answer.map(to).sort((a, b) => a - b) };
}

const ORDER = AREAS.flatMap((a) => a.questions.map((q) => q.id));
const MULTIPLE = AREAS.flatMap((a) => a.questions.filter((q) => q.answer.length > 1).map((q) => q.id));

const TEST: FinalArea[] = AREAS.map((a) => ({
  id: a.id,
  title: a.title,
  short: a.short,
  questions: a.questions.map((raw) => {
    const q = arrange(raw);
    return {
      id: q.id,
      kind: q.kind,
      q: rich(q.q),
      code: q.code ? [q.code] : undefined,
      options: q.options.map((o) => rich(o)),
      columns: q.columns,
      answer: q.answer,
      explain: <p>{rich(q.explain)}</p>,
      lessons: [{ href: `/testing/${q.lesson}/`, title: TITLES.get(q.lesson) ?? q.lesson, short: SHORT[q.lesson] }],
      measure: q.measure,
    };
  }),
}));

export default function TestingFinalTest() {
  return <FinalTest name="Testing" areas={TEST} measureName="Ausgabe" />;
}
