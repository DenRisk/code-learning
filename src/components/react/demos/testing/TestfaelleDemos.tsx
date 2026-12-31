'use client';

import { useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-testfaelle.css';

// Zwei kleine Demos zur Lektion „Die richtigen Testfälle finden“. Grün und Rot rechnen die Funktionen unten aus.

/** Die Regel: ab 50 € ist der Versand kostenlos */
const rule = (total: number) => (total >= 5000 ? 0 : 499);

/** Vitest schreibt eine positive Null in der Meldung als +0 */
const show = (n: number) => (n === 0 ? '+0' : String(n));

/** Ein Testfall wie im Code der Lektion. Meldung aus Vitest 5.1.2, ohne den Zusatz „// Object.is equality“. */
function runCase(fn: (total: number) => number, total: number): TestCase {
  const expected = rule(total);
  const received = fn(total);
  const ok = Object.is(received, expected);
  return {
    name: `costs ${expected} for a total of ${total}`,
    status: ok ? 'pass' : 'fail',
    message: ok ? undefined : `expected ${show(received)} to be ${show(expected)}`,
  };
}

const Model = () => <small className="ttf-note">Vereinfachtes Modell: Die Testanzeige ist nachgebaut.</small>;

/* ---------- 1. Wo steckt der Fehler? ---------- */

const VARIANTS = {
  gt: { label: 'total > 5000', fn: (t: number) => (t > 5000 ? 0 : 499) },
  low: { label: 'total >= 4999', fn: (t: number) => (t >= 4999 ? 0 : 499) },
  eq: { label: 'total === 5000', fn: (t: number) => (t === 5000 ? 0 : 499) },
  ok: { label: 'total >= 5000 (richtig)', fn: rule },
} as const;
type Variant = keyof typeof VARIANTS;
const VARIANT_OPTIONS = (Object.keys(VARIANTS) as Variant[]).map((value) => ({ value, label: VARIANTS[value].label }));

const VALUES = [2000, 4999, 5000, 5001, 8000];
const START = [2000, 8000];

const caseCode = (condition: string, totals: number[]) => `function shippingCost(total: number): number {
  return ${condition} ? 0 : 499;
}

test.each([
${totals.map((t) => `  { total: ${t}, expected: ${rule(t)} },`).join('\n')}
])('costs $expected for a total of $total',
  ({ total, expected }) => {
    expect(shippingCost(total)).toBe(expected);
  });`;

export function GrenzwerteDemo() {
  const [variant, setVariant] = useState<Variant>('gt');
  const [picked, setPicked] = useState<number[]>(START);
  const totals = VALUES.filter((v) => picked.includes(v));
  const tests = totals.map((t) => runCase(VARIANTS[variant].fn, t));
  const found = tests.filter((t) => t.status === 'fail').length;
  const finders = VALUES.filter((v) => VARIANTS[variant].fn(v) !== rule(v));
  const condition = VARIANTS[variant].label.replace(' (richtig)', '');
  return (
    <MiniPlayground
      title="Wo steckt der Fehler?"
      task="Ab 5000 Cent ist der Versand frei. Wähle Testwerte, bis ein Test rot wird."
      onReset={() => {
        setVariant('gt');
        setPicked(START);
      }}
      controls={
        <>
          <Select label="Bedingung im Code" value={variant} options={VARIANT_OPTIONS} onChange={setVariant} />
          <fieldset className="pg-field">
            <legend className="pg-field-head">Testwerte in Cent</legend>
            <div className="ttf-values">
              {VALUES.map((v) => (
                <label key={v} className="ttf-value">
                  <input
                    type="checkbox"
                    checked={picked.includes(v)}
                    onChange={(e) => setPicked(e.target.checked ? [...picked, v] : picked.filter((p) => p !== v))}
                  />
                  {v}
                </label>
              ))}
            </div>
          </fieldset>
        </>
      }
      result={
        <>
          {variant === 'ok' ? (
            <>Der Code hält die Regel ein. Alle Testwerte sind grün.</>
          ) : found > 0 ? (
            <>
              <strong>Fehler gefunden.</strong> Von den fünf Werten {finders.length === 1 ? 'verrät ihn nur' : 'verraten ihn'} {finders.join(' und ')}.
            </>
          ) : totals.length === 0 ? (
            <>Ohne Testfall bleibt der Fehler unbemerkt.</>
          ) : (
            <>
              <strong>Alles grün, aber der Code ist falsch.</strong> Deine Werte treffen die Stelle nicht.
            </>
          )}
          <Model />
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={caseCode(condition, totals)} label="Funktion und Tests" /> }]}
    >
      {tests.length > 0 ? <TestReport file="shipping.test.ts" tests={tests} /> : <p className="ttf-empty">Noch kein Testwert gewählt.</p>}
    </MiniPlayground>
  );
}

/* ---------- 2. Ein Test mit mehreren Prüfungen oder test.each ---------- */

type Style = 'single' | 'each';
const ROWS = [4999, 5000, 8000];
const wrongLimit = (total: number) => (total >= 500000 ? 0 : 499);

const SINGLE_CODE = `test('charges shipping by total', () => {
  expect(shippingCost(4999)).toBe(499);
  expect(shippingCost(5000)).toBe(0);
  expect(shippingCost(8000)).toBe(0);
});`;

const EACH_CODE = `test.each([
  { total: 4999, expected: 499 },
  { total: 5000, expected: 0 },
  { total: 8000, expected: 0 },
])('costs $expected for a total of $total',
  ({ total, expected }) => {
    expect(shippingCost(total)).toBe(expected);
  });`;

export function TabelleDemo() {
  const [style, setStyle] = useState<Style>('single');
  const [bug, setBug] = useState(true);
  const cases = ROWS.map((t) => runCase(bug ? wrongLimit : rule, t));
  // Ein normales expect bricht den Test beim ersten Fehler ab: Nur diese Meldung ist sichtbar.
  const firstFail = cases.find((c) => c.status === 'fail');
  const tests: TestCase[] =
    style === 'each' ? cases : [{ name: 'charges shipping by total', status: firstFail ? 'fail' : 'pass', message: firstFail?.message }];
  return (
    <MiniPlayground
      title="Ein Test oder eine Tabelle?"
      task="Beide prüfen 4999, 5000 und 8000 Cent. Welche sagt dir mehr?"
      onReset={() => {
        setStyle('single');
        setBug(true);
      }}
      controls={
        <>
          <Segmented
            label="Schreibweise"
            value={style}
            onChange={setStyle}
            options={[
              { value: 'single', label: 'Ein Test' },
              { value: 'each', label: 'test.each' },
            ]}
          />
          <Toggle label="Fehler im Code" hint="Grenze bei 500000 statt 5000 Cent" checked={bug} onChange={setBug} />
        </>
      }
      result={
        <>
          {!bug ? (
            style === 'each' ? (
              <>Drei grüne Zeilen. Jeder Testfall steht mit seinen Werten da.</>
            ) : (
              <>Grün. Welche Werte geprüft wurden, steht nur im Code.</>
            )
          ) : style === 'each' ? (
            <>Jede Zeile läuft für sich. Du siehst: 5000 und 8000 sind falsch, 4999 stimmt.</>
          ) : (
            <>
              Der Test endet bei der ersten falschen Prüfung. Zu <strong>8000</strong> erfährst du nichts.
            </>
          )}
          <Model />
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={style === 'each' ? EACH_CODE : SINGLE_CODE} label="Testcode" /> }]}
    >
      <TestReport file="shipping.test.ts" tests={tests} />
    </MiniPlayground>
  );
}
