'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-erster-test.css';

// Drei kleine Demos zur Lektion „Der erste Test mit Vitest“.
// Die Shop-Funktionen laufen wirklich, die Testanzeige ist nachgebaut. Meldungen: Lauf mit Vitest 5.1.2, ohne den Zusatz „// Object.is equality“.

interface Item {
  price: number;
  quantity: number;
}

const cartTotal = (items: Item[]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);
/** Bewusst falsch: vergisst die Menge */
const cartTotalBroken = (items: Item[]) => items.reduce((sum, i) => sum + i.price, 0);

const shippingCost = (total: number) => (total >= 5000 ? 0 : 499);
/** Bewusst falsch: > statt >= */
const shippingCostBroken = (total: number) => (total > 5000 ? 0 : 499);

/** Vitest schreibt eine 0 im Satz der Meldung als +0 */
const show = (n: number) => (n === 0 ? '+0' : String(n));
const messageFor = (received: number, expected: number) => `expected ${show(received)} to be ${show(expected)}`;

const MODEL = <span className="ter-model">Vereinfachtes Modell: Die Testanzeige ist nachgebaut.</span>;

/* ---------- 1. Arrange, Act, Assert ---------- */

const ITEMS: Item[] = [
  { price: 4999, quantity: 2 },
  { price: 1999, quantity: 1 },
];
const EXPECTED_TOTAL = 11997;

// step: ab welchem Schritt die Zeile dran ist, 0 = nie hervorgehoben
const AAA_LINES: readonly { text: string; step: number; note?: boolean }[] = [
  { text: "test('adds up all items', () => {", step: 0 },
  { text: '  // Arrange', step: 1, note: true },
  { text: '  const items = [keyboard, mouse];', step: 1 },
  { text: '  // Act', step: 2, note: true },
  { text: '  const total = cartTotal(items);', step: 2 },
  { text: '  // Assert', step: 3, note: true },
  { text: '  expect(total).toBe(11997);', step: 3 },
  { text: '});', step: 0 },
];

type Version = 'ok' | 'broken';

export function DreiSchritteDemo() {
  const [version, setVersion] = useState<Version>('ok');
  const [step, setStep] = useState(0);
  const total = (version === 'ok' ? cartTotal : cartTotalBroken)(ITEMS);
  const passed = Object.is(total, EXPECTED_TOTAL);
  const report: TestCase = {
    name: 'adds up all items',
    status: step < 3 ? 'open' : passed ? 'pass' : 'fail',
    message: step === 3 && !passed ? messageFor(total, EXPECTED_TOTAL) : undefined,
  };
  return (
    <MiniPlayground
      title="Ein Test in drei Schritten"
      task="Erst durchgehen, dann Fehler einbauen."
      onReset={() => {
        setVersion('ok');
        setStep(0);
      }}
      controls={
        <Segmented
          label="cartTotal"
          value={version}
          onChange={setVersion}
          options={[
            { value: 'ok', label: 'richtig' },
            { value: 'broken', label: 'vergisst die Menge' },
          ]}
        />
      }
      result={
        <>
          {step === 0 && <>Der Test hat noch nicht begonnen.</>}
          {step === 1 && (
            <>
              <strong>Arrange:</strong> Zwei Tastaturen und eine Maus liegen bereit.
            </>
          )}
          {step === 2 && (
            <>
              <strong>Act:</strong> <code>cartTotal</code> läuft und gibt {total} zurück. Geprüft ist noch nichts.
            </>
          )}
          {step === 3 && (
            <>
              <strong>Assert:</strong> {total} {passed ? 'stimmt, also grün.' : `statt ${EXPECTED_TOTAL}, also rot.`}
            </>
          )}
        </>
      }
      details={[
        {
          label: 'Testdaten',
          content: (
            <>
              <MiniCode
                lang="text"
                label="Testdaten, Preise in Cent"
                code={`const keyboard = {
  id: 1, name: 'Keyboard',
  price: 4999, quantity: 2,
};
const mouse = {
  id: 2, name: 'Mouse',
  price: 1999, quantity: 1,
};`}
              />
              {MODEL}
            </>
          ),
        },
      ]}
    >
      <ol className="ter-code" aria-label="Code des Tests">
        {AAA_LINES.map((l) => {
          const on = step > 0 && l.step === step;
          return (
            <li key={l.text} className="ter-line" data-on={on} data-note={!!l.note} aria-current={on && !l.note ? 'step' : undefined}>
              <span className="ter-mark" aria-hidden="true">
                {on && !l.note ? '›' : ''}
              </span>
              <span lang="en">{l.text}</span>
            </li>
          );
        })}
      </ol>
      <div className="ter-steps">
        <button type="button" className="ter-btn" aria-disabled={step === 0} onClick={() => setStep(Math.max(0, step - 1))}>
          Zurück
        </button>
        <button type="button" className="ter-btn" aria-disabled={step === 3} onClick={() => setStep(Math.min(3, step + 1))}>
          Weiter
        </button>
      </div>
      <TestReport tests={[report]} file="cart.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. Eine rote Meldung lesen ---------- */

type Part = 'name' | 'values' | 'line';
type Fault = 'code' | 'test';

export function MeldungLesenDemo() {
  const [fault, setFault] = useState<Fault>('code');
  const [part, setPart] = useState<Part>('name');
  const received = (fault === 'code' ? shippingCostBroken : shippingCost)(5000);
  const expected = fault === 'code' ? 0 : 499;
  const lines: { text: string; part: Part }[] = [
    { text: 'FAIL shipping.test.ts > ships for free from 50 euros', part: 'name' },
    { text: `AssertionError: ${messageFor(received, expected)}`, part: 'values' },
    { text: '- Expected', part: 'values' },
    { text: '+ Received', part: 'values' },
    { text: `- ${expected}`, part: 'values' },
    { text: `+ ${received}`, part: 'values' },
    { text: '❯ shipping.test.ts:9:30', part: 'line' },
    { text: `9| expect(shippingCost(5000)).toBe(${expected});`, part: 'line' },
  ];
  return (
    <MiniPlayground
      title="Die rote Meldung lesen"
      task="Fehler in der Funktion oder im Test?"
      onReset={() => {
        setFault('code');
        setPart('name');
      }}
      controls={
        <>
          <Segmented
            label="Meldung"
            value={fault}
            onChange={setFault}
            options={[
              { value: 'code', label: 'Beispiel A' },
              { value: 'test', label: 'Beispiel B' },
            ]}
          />
          <Segmented
            label="Teil der Meldung"
            value={part}
            onChange={setPart}
            options={[
              { value: 'name', label: '1. Name' },
              { value: 'values', label: '2. Werte' },
              { value: 'line', label: '3. Zeile' },
            ]}
          />
        </>
      }
      result={
        <>
          {part === 'name' && <>Der Name nennt die Regel: Ab 50 Euro ist der Versand kostenlos.</>}
          {part === 'values' && (
            <>
              Der Test erwartet {expected}, die Funktion liefert {received}.
            </>
          )}
          {part === 'line' &&
            (fault === 'code' ? (
              <>
                Der Test passt zur Regel, also ist die <strong>Funktion</strong> falsch: Sie prüft <code>&gt;</code> statt <code>&gt;=</code>.
              </>
            ) : (
              <>
                Die 0 passt zur Regel, also ist der <strong>Test</strong> falsch: In <code>toBe</code> steht 499.
              </>
            ))}
        </>
      }
      details={[
        {
          label: 'Zur Anzeige',
          content: <p>Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Der Text stammt aus einem echten Lauf und ist gekürzt.</p>,
        },
      ]}
    >
      <ol className="ter-code" aria-label="Meldung von Vitest">
        {lines.map((l, i) => (
          <li key={i} className="ter-line" data-on={l.part === part}>
            <span className="ter-mark" aria-hidden="true">
              {l.part === part ? '›' : ''}
            </span>
            <span lang="en">{l.text}</span>
          </li>
        ))}
      </ol>
    </MiniPlayground>
  );
}

/* ---------- 3. Welche Tests laufen? ---------- */

type Filter = 'all' | 'name' | 'only';

export function TestauswahlDemo() {
  const [filter, setFilter] = useState<Filter>('all');
  const [broken, setBroken] = useState(true);
  const shipping = broken ? shippingCostBroken : shippingCost;
  const cases = [
    { name: 'charges shipping below 50 euros', received: shipping(4999), expected: 499 },
    { name: 'ships for free from 50 euros', received: shipping(5000), expected: 0 },
    { name: 'adds up all items', received: cartTotal(ITEMS), expected: EXPECTED_TOTAL },
  ];
  const runs = (name: string, i: number) => filter === 'all' || (filter === 'name' ? /free/.test(name) : i === 0);
  const tests = cases.map((c, i): TestCase => {
    if (!runs(c.name, i)) return { name: c.name, status: 'skip' };
    const ok = Object.is(c.received, c.expected);
    return { name: c.name, status: ok ? 'pass' : 'fail', message: ok ? undefined : messageFor(c.received, c.expected) };
  });
  return (
    <MiniPlayground
      title="Welche Tests laufen?"
      task="Der Fehler ist eingebaut. Bei welcher Auswahl bleibt der Lauf trotzdem grün?"
      onReset={() => {
        setFilter('all');
        setBroken(true);
      }}
      controls={
        <>
          <Segmented
            label="Auswahl"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'alle' },
              { value: 'name', label: '-t "free"' },
              { value: 'only', label: 'test.only' },
            ]}
          />
          <Toggle label="Fehler in shippingCost" hint="> statt >= an der Grenze" checked={broken} onChange={setBroken} />
        </>
      }
      result={
        <>
          {filter === 'all' && (broken ? <>Alle drei Tests laufen, einer findet den Fehler.</> : <>Alle drei Tests laufen und sind grün.</>)}
          {filter === 'name' &&
            (broken ? <>Nur der Test mit „free“ im Namen läuft. Er findet den Fehler.</> : <>Nur der Test mit „free“ im Namen läuft. Die anderen sind übersprungen.</>)}
          {filter === 'only' &&
            (broken ? (
              <>
                Der Lauf ist <strong>grün, obwohl der Fehler da ist</strong>. Der Test, der ihn findet, wurde übersprungen.
              </>
            ) : (
              <>
                Nur der erste Test läuft, denn er ist mit <code>.only</code> markiert.
              </>
            ))}
          {MODEL}
        </>
      }
    >
      <TestReport tests={tests} file="cart.test.ts" />
    </MiniPlayground>
  );
}
