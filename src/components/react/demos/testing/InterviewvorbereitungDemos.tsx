'use client';

import { useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-interviewvorbereitung.css';

// Zwei Demos zur Lektion „Interviewvorbereitung“. Jeder eingebaute Fehler ist eine echte Funktion,
// grün und rot werden damit ausgerechnet. Die Meldungen entsprechen einem Lauf mit Vitest 5.1.2.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';

/* ---------- 1. Drei Tests für die Rückgabe ---------- */

type Delivery = { deliveredOn: string; refunded: boolean };
type CanReturn = (order: Delivery, today: string) => boolean;

const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

const canReturn: CanReturn = (order, today) => daysBetween(order.deliveredOn, today) <= 14 && !order.refunded;

const RETURN_BUGS: { label: string; run: CanReturn }[] = [
  { label: 'Der letzte Tag wird abgelehnt', run: (o, today) => daysBetween(o.deliveredOn, today) < 14 && !o.refunded },
  { label: 'Ein Tag zu lang erlaubt', run: (o, today) => daysBetween(o.deliveredOn, today) <= 15 && !o.refunded },
  { label: 'Die Frist fehlt ganz', run: (o) => !o.refunded },
  { label: 'Geld kommt zweimal zurück', run: (o, today) => daysBetween(o.deliveredOn, today) <= 14 },
];

const RETURN_CASES: { id: string; label: string; today: string; refunded: boolean }[] = [
  { id: 'early', label: 'Tag 3: erlaubt', today: '2026-03-04', refunded: false },
  { id: 'last', label: 'Tag 14: erlaubt', today: '2026-03-15', refunded: false },
  { id: 'over', label: 'Tag 15: abgelehnt', today: '2026-03-16', refunded: false },
  { id: 'late', label: 'Tag 60: abgelehnt', today: '2026-04-30', refunded: false },
  { id: 'twice', label: 'Tag 3, schon erstattet: abgelehnt', today: '2026-03-04', refunded: true },
];

/** Der Testfall findet den Fehler, wenn die kaputte Funktion etwas anderes liefert als die richtige */
function finds(testCase: (typeof RETURN_CASES)[number], broken: CanReturn): boolean {
  const order = { deliveredOn: '2026-03-01', refunded: testCase.refunded };
  return broken(order, testCase.today) !== canReturn(order, testCase.today);
}

const START_CASES = ['early', 'late'];

export function TestplanDemo() {
  const [chosen, setChosen] = useState<string[]>(START_CASES);
  const tests = RETURN_CASES.filter((c) => chosen.includes(c.id));
  const found = RETURN_BUGS.map((bug) => tests.some((c) => finds(c, bug.run)));
  const count = found.filter(Boolean).length;
  const all = count === RETURN_BUGS.length;

  let text = 'Welcher Testfall würde einen der offenen Fehler bemerken?';
  if (all && tests.length === 3) text = 'Drei Tests reichen: beide Seiten der Grenze und die doppelte Erstattung.';
  else if (all) text = `Alles gefunden, aber mit ${tests.length} Tests. Auf welchen kannst du verzichten?`;
  else if (tests.length > 3) text = 'Mehr als drei Tests, und trotzdem ist noch etwas offen.';

  return (
    <MiniPlayground
      title="Du hast Zeit für drei Tests"
      task="Wähle drei Testfälle, die zusammen alle vier Fehler finden."
      onReset={() => setChosen(START_CASES)}
      result={
        <>
          <strong>{count} von 4 gefunden.</strong> {text}
        </>
      }
      details={[
        {
          label: 'Hinweis',
          content: <p className="tiv-note">Vereinfachtes Modell: Die Demo baut jeden Fehler einzeln in canReturn ein und führt deine Testfälle damit aus. Tag 0 ist der Tag der Lieferung.</p>,
        },
      ]}
    >
      <fieldset className="tiv-list">
        <legend>Deine Testfälle</legend>
        {RETURN_CASES.map((c) => (
          <label key={c.id} className="tiv-check">
            <input
              type="checkbox"
              checked={chosen.includes(c.id)}
              onChange={(e) => setChosen(e.target.checked ? [...chosen, c.id] : chosen.filter((id) => id !== c.id))}
            />
            <span>{c.label}</span>
          </label>
        ))}
      </fieldset>
      <div>
        <p className="tiv-head">Mögliche Fehler im Code</p>
        <ul className="tiv-bugs">
          {RETURN_BUGS.map((bug, i) => (
            <li key={bug.label}>
              <span>{bug.label}</span>
              <span className="tiv-state" data-found={found[i]}>
                {found[i] ? 'gefunden' : 'offen'}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Review: Welchen Fehler übersieht der Test? ---------- */

interface Bug {
  label: string;
  text: ReactNode;
  /** Meldungen für [ursprünglicher Test, besserer Test], undefined heißt grün */
  run: () => [string | undefined, string | undefined];
}

interface Review {
  value: string;
  label: string;
  name: string;
  code: string;
  better: string;
  bugs: Bug[];
}

const list = (names: string[]) => (names.length ? `[ ${names.map((n) => `'${n}'`).join(', ')} ]` : '[]');
const toBe = (received: unknown, expected: unknown) => (Object.is(received, expected) ? undefined : `expected ${received} to be ${expected}`);

const PRODUCTS = ['Mug', 'Poster', 'Travel Mug'];
type Search = (term: string) => string[];
const searchProducts: Search = (term) => PRODUCTS.filter((name) => name.toLowerCase().includes(term));

function runSearch(search: Search): [string | undefined, string | undefined] {
  const names = search('mug');
  const wrong = names.find((name) => !name.includes('Mug'));
  const expected = ['Mug', 'Travel Mug'];
  const same = names.length === expected.length && names.every((name, i) => name === expected[i]);
  return [wrong && `expected '${wrong}' to contain 'Mug'`, same ? undefined : `expected ${list(names)} to deeply equal ${list(expected)}`];
}

function runReturn(check: CanReturn): [string | undefined, string | undefined] {
  const run = (refunded: boolean) => toBe(check({ deliveredOn: '2026-03-01', refunded }, '2026-03-20'), false);
  return [run(true), run(false)];
}

type Item = { price: number; quantity: number };
type Total = (items: Item[]) => number;
const cartTotal: Total = (items) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);

function runTotal(total: Total): [string | undefined, string | undefined] {
  const items = (quantity: number) => [
    { price: 1299, quantity },
    { price: 1999, quantity: 1 },
  ];
  return [toBe(total(items(1)), 3298), toBe(total(items(2)), 4597)];
}

type Discount = (total: number, percent: number) => number;
const applyDiscount: Discount = (total, percent) => Math.round((total * (100 - percent)) / 100);

function runDiscount(discount: Discount): [string | undefined, string | undefined] {
  const price = discount(5000, 20);
  return [price < 5000 ? undefined : `expected ${price} to be less than 5000`, toBe(price, 4000)];
}

const NO_BUG = 'Kein Fehler';

const REVIEWS: Review[] = [
  {
    value: 'search',
    label: '1. Suche',
    name: 'finds products by name',
    code: `const found = searchProducts('mug');
for (const product of found) {
  expect(product.name).toContain('Mug');
}`,
    better: `const found = searchProducts('mug');

expect(found.map((p) => p.name))
  .toEqual(['Mug', 'Travel Mug']);`,
    bugs: [
      { label: NO_BUG, run: () => runSearch(searchProducts), text: <>Beide Tests sind grün. Was passiert, wenn die Suche kaputt ist?</> },
      {
        label: 'Findet nie etwas',
        run: () => runSearch(() => []),
        text: <>Übersehen. Bei einer leeren Liste läuft die Schleife kein einziges Mal, also wird nichts geprüft.</>,
      },
      {
        label: 'Findet nur den ersten Treffer',
        run: () => runSearch((term) => searchProducts(term).slice(0, 1)),
        text: <>Übersehen. Der Test schaut, ob die Treffer passen, aber nicht, ob alle da sind.</>,
      },
      { label: 'Liefert alle Produkte', run: () => runSearch(() => PRODUCTS), text: <>Bemerkt. Das Poster gehört nicht zu den Treffern.</> },
    ],
  },
  {
    value: 'return',
    label: '2. Rückgabe',
    name: 'rejects a late return',
    code: `const order = {
  deliveredOn: '2026-03-01',
  refunded: true,
};
expect(canReturn(order, '2026-03-20'))
  .toBe(false);`,
    better: `const order = {
  deliveredOn: '2026-03-01',
  refunded: false,
};
expect(canReturn(order, '2026-03-20'))
  .toBe(false);`,
    bugs: [
      { label: NO_BUG, run: () => runReturn(canReturn), text: <>Beide Tests sind grün. Aus welchem Grund wird die Rückgabe abgelehnt?</> },
      {
        label: 'Prüft die Frist nicht',
        run: () => runReturn((o) => !o.refunded),
        text: <>Übersehen, obwohl der Name genau das verspricht. Abgelehnt wird hier, weil das Geld schon zurück ist.</>,
      },
      {
        label: 'Prüft die Erstattung nicht',
        run: () => runReturn((o, today) => daysBetween(o.deliveredOn, today) <= 14),
        text: <>Von beiden übersehen. Dafür braucht es einen eigenen Test: schon erstattet, aber innerhalb der Frist.</>,
      },
      { label: 'Erlaubt immer alles', run: () => runReturn(() => true), text: <>Bemerkt. So grobe Fehler findet auch der erste Test.</> },
    ],
  },
  {
    value: 'total',
    label: '3. Summe',
    name: 'adds up the cart',
    code: `const total = cartTotal([
  { price: 1299, quantity: 1 },
  { price: 1999, quantity: 1 },
]);
expect(total).toBe(3298);`,
    better: `const total = cartTotal([
  { price: 1299, quantity: 2 },
  { price: 1999, quantity: 1 },
]);
expect(total).toBe(4597);`,
    bugs: [
      { label: NO_BUG, run: () => runTotal(cartTotal), text: <>Beide Tests sind grün. Schau dir die Testdaten an.</> },
      {
        label: 'Vergisst die Menge',
        run: () => runTotal((items) => items.reduce((sum, i) => sum + i.price, 0)),
        text: <>Übersehen. Mal 1 ändert nichts. Die Testdaten verstecken den Fehler.</>,
      },
      {
        label: 'Zählt nur den ersten Artikel',
        run: () => runTotal((items) => cartTotal(items.slice(0, 1))),
        text: <>Bemerkt, weil zwei Artikel im Warenkorb liegen.</>,
      },
      { label: 'Rechnet den Versand mit', run: () => runTotal((items) => cartTotal(items) + 499), text: <>Bemerkt, weil die Summe genau verglichen wird.</> },
    ],
  },
  {
    value: 'discount',
    label: '4. Rabatt',
    name: 'takes 20 percent off',
    code: `const price = applyDiscount(5000, 20);

expect(price).toBeLessThan(5000);`,
    better: `const price = applyDiscount(5000, 20);

expect(price).toBe(4000);`,
    bugs: [
      { label: NO_BUG, run: () => runDiscount(applyDiscount), text: <>Beide Tests sind grün. Welche Preise würde der erste noch durchlassen?</> },
      {
        label: 'Zieht 20 Cent statt 20 Prozent ab',
        run: () => runDiscount((total, percent) => total - percent),
        text: <>Übersehen. 4980 ist auch kleiner als 5000.</>,
      },
      {
        label: 'Gibt den Rabatt statt des Preises zurück',
        run: () => runDiscount((total, percent) => Math.round((total * percent) / 100)),
        text: <>Übersehen. 1000 ist auch kleiner als 5000.</>,
      },
      { label: 'Zieht nichts ab', run: () => runDiscount((total) => total), text: <>Bemerkt. Auch ein zu hoher Preis fiele auf, ein zu niedriger nie.</> },
    ],
  },
];

export function ReviewDemo() {
  const [value, setValue] = useState(REVIEWS[0].value);
  const [bugLabel, setBugLabel] = useState(NO_BUG);
  const review = REVIEWS.find((r) => r.value === value) ?? REVIEWS[0];
  const bug = review.bugs.find((b) => b.label === bugLabel) ?? review.bugs[0];
  const [original, better] = bug.run();

  function handleReview(next: string) {
    setValue(next);
    setBugLabel(NO_BUG);
  }

  const tests: TestCase[] = [
    { name: review.name, status: original ? 'fail' : 'pass', message: original },
    { name: `${review.name} (improved)`, status: better ? 'fail' : 'pass', message: better },
  ];

  return (
    <MiniPlayground
      title="Was übersieht der Test?"
      onReset={() => handleReview(REVIEWS[0].value)}
      controls={
        <>
          <Select label="Test im Review" value={review.value} options={REVIEWS} onChange={handleReview} />
          <Select label="Fehler im Code einbauen" value={bug.label} options={review.bugs.map((b) => ({ value: b.label, label: b.label }))} onChange={setBugLabel} />
        </>
      }
      result={bug.text}
      details={[
        { label: 'Besserer Test', content: <MiniCode lang="text" code={review.better} label={`${review.name} (improved)`} /> },
        { label: 'Hinweis', content: <p className="tiv-note">{MODEL}</p> },
      ]}
    >
      <pre className="tiv-code" tabIndex={0} aria-label={`Test: ${review.name}`}>
        <code>{review.code}</code>
      </pre>
      <TestReport tests={tests} />
    </MiniPlayground>
  );
}
