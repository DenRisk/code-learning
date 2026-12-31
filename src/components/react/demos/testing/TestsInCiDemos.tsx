'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-tests-in-ci.css';

// Drei Demos zur Lektion „Tests in der CI“. Demo 1 und 2 sind Rechenmodelle mit angenommenen Minuten. Wie Playwright
// die Tests verteilt (Demo 2) und was --changed auswählt (Demo 3), stammt aus echten Läufen mit Playwright 1.66 und Vitest 5.1.2.

/* ---------- 1. Pipeline umordnen ---------- */

type JobId = 'types' | 'unit' | 'e2e';
type Order = 'types' | 'e2e' | 'all';
type Fault = 'none' | JobId;

/** Angenommene Dauer in Minuten */
const JOBS: Record<JobId, { name: string; minutes: number }> = {
  types: { name: 'Typen', minutes: 1 },
  unit: { name: 'Unit-Tests', minutes: 2 },
  e2e: { name: 'E2E-Tests', minutes: 9 },
};

const SEQUENCE: Record<Order, readonly JobId[]> = {
  types: ['types', 'unit', 'e2e'],
  e2e: ['e2e', 'unit', 'types'],
  all: ['types', 'unit', 'e2e'],
};

const TOTAL = JOBS.types.minutes + JOBS.unit.minutes + JOBS.e2e.minutes;

interface Planned {
  id: JobId;
  start: number;
  status: 'pass' | 'fail' | 'skip';
}

function runPipeline(order: Order, fault: Fault) {
  let clock = 0;
  let stopped = false;
  const jobs: Planned[] = SEQUENCE[order].map((id) => {
    const start = order === 'all' ? 0 : clock;
    if (stopped) return { id, start, status: 'skip' };
    clock = start + JOBS[id].minutes;
    if (id !== fault) return { id, start, status: 'pass' };
    stopped = order !== 'all';
    return { id, start, status: 'fail' };
  });
  const ran = jobs.filter((j) => j.status !== 'skip');
  const failed = jobs.find((j) => j.status === 'fail');
  return {
    jobs,
    answer: failed ? failed.start + JOBS[failed.id].minutes : Math.max(...ran.map((j) => j.start + JOBS[j.id].minutes)),
    cost: ran.reduce((sum, j) => sum + JOBS[j.id].minutes, 0),
    red: Boolean(failed),
  };
}

const min = (n: number) => `${n} ${n === 1 ? 'Minute' : 'Minuten'}`;
const WORD = { pass: 'grün', fail: 'rot', skip: 'nicht gestartet' } as const;

function pipelineText(order: Order, fault: Fault): string {
  if (fault === 'none') return order === 'all' ? 'Alles grün: Du wartest nur auf den längsten Job.' : 'Alles grün: Die Reihenfolge ändert nichts, du wartest auf die Summe.';
  if (order === 'all') return 'Die Antwort kommt früh. Die anderen Jobs laufen trotzdem zu Ende und kosten Rechenzeit.';
  if (order === 'types') return fault === 'e2e' ? 'Diesen Fehler findet nur der langsame Job. Er kommt als Letzter dran.' : 'Ein schneller Job findet den Fehler. Die E2E-Tests starten gar nicht erst.';
  return fault === 'e2e' ? 'Hier hilft es, mit E2E zu beginnen.' : 'Du wartest neun Minuten auf grüne E2E-Tests, bevor der Fehler auffällt.';
}

export function PipelineDemo() {
  const [order, setOrder] = useState<Order>('e2e');
  const [fault, setFault] = useState<Fault>('types');
  const plan = runPipeline(order, fault);
  return (
    <MiniPlayground
      title="Pipeline umordnen"
      task="Wann fällt der Fehler auf?"
      onReset={() => {
        setOrder('e2e');
        setFault('types');
      }}
      controls={
        <>
          <Segmented
            label="Die Pipeline beginnt mit"
            value={order}
            options={[
              { value: 'e2e', label: 'E2E' },
              { value: 'types', label: 'Typen' },
              { value: 'all', label: 'allem' },
            ]}
            onChange={setOrder}
          />
          <Segmented
            label="Welcher Job wird rot?"
            value={fault}
            options={[
              { value: 'types', label: 'Typen' },
              { value: 'unit', label: 'Unit' },
              { value: 'e2e', label: 'E2E' },
              { value: 'none', label: 'keiner' },
            ]}
            onChange={setFault}
          />
        </>
      }
      result={pipelineText(order, fault)}
      details={[
        {
          label: 'Rechenmodell',
          content: (
            <p className="tci-note">
              Vereinfachtes Modell mit angenommenen Zeiten: Typen 1 Minute, Unit-Tests 2, E2E-Tests 9. Nacheinander startet ein Job erst, wenn der vorige grün
              ist. Bei „allem“ starten alle zugleich auf eigenen Maschinen, und Rot in einem Job hält die anderen nicht an. Einrichten und Warten auf eine freie
              Maschine sind nicht mitgerechnet.
            </p>
          ),
        },
      ]}
    >
      <div className="tci-box">
        <ol className="tci-jobs" aria-label="Jobs der Pipeline">
          {plan.jobs.map((j) => (
            <li key={j.id} data-status={j.status}>
              <p>
                <span>{JOBS[j.id].name}</span>
                <strong>{WORD[j.status]}</strong>
              </p>
              <div className="tci-track" aria-hidden="true">
                {j.status !== 'skip' && (
                  <span
                    style={{
                      left: `${(j.start / TOTAL) * 100}%`,
                      width: `${(JOBS[j.id].minutes / TOTAL) * 100}%`,
                    }}
                  />
                )}
              </div>
            </li>
          ))}
        </ol>
        <dl className="tci-facts">
          <div>
            <dt>{plan.red ? 'Rot nach' : 'Alles grün nach'}</dt>
            <dd>{min(plan.answer)}</dd>
          </div>
          <div>
            <dt>Rechenzeit</dt>
            <dd>{min(plan.cost)}</dd>
          </div>
        </dl>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Auf Maschinen verteilen ---------- */

type Count = '1' | '2' | '3' | '4';

const SETUP = 2;

/** Tests je Maschine, wie Playwright 1.66 sie verteilt hat (`--list --shard=i/n`) */
const SPLIT: Record<'files' | 'tests', Record<Count, readonly number[]>> = {
  files: { '1': [16], '2': [12, 4], '3': [12, 0, 4], '4': [4, 8, 0, 4] },
  tests: { '1': [16], '2': [8, 8], '3': [6, 5, 5], '4': [4, 4, 4, 4] },
};

function shardText(count: Count, single: boolean, loads: readonly number[]): string {
  if (count === '1') return 'Eine Maschine macht alles nacheinander.';
  if (loads.includes(0)) return 'Eine Maschine geht leer aus. Du wartest auf die mit der großen Datei.';
  if (!single) return 'Ganze Dateien lassen sich nicht teilen. Du wartest auf die vollste Maschine.';
  return 'Alle sind fast gleichzeitig fertig. Das Einrichten zahlt trotzdem jede Maschine.';
}

export function ShardDemo() {
  const [count, setCount] = useState<Count>('3');
  const [single, setSingle] = useState(false);
  const loads = SPLIT[single ? 'tests' : 'files'][count];
  const wait = Math.max(...loads) + SETUP;
  const cost = loads.reduce((sum, n) => sum + n + SETUP, 0);
  return (
    <MiniPlayground
      title="16 Tests verteilen"
      task="Wie viele Maschinen lohnen sich?"
      onReset={() => {
        setCount('3');
        setSingle(false);
      }}
      controls={
        <>
          <Segmented
            label="Maschinen"
            value={count}
            options={[
              { value: '1', label: '1' },
              { value: '2', label: '2' },
              { value: '3', label: '3' },
              { value: '4', label: '4' },
            ]}
            onChange={setCount}
          />
          <Toggle label="fullyParallel: true" hint="verteilt Tests statt Dateien" checked={single} onChange={setSingle} />
        </>
      }
      result={shardText(count, single, loads)}
      details={[
        {
          label: 'Rechenmodell',
          content: (
            <p className="tci-note">
              Echt ist die Verteilung: Playwright 1.66 hat fünf Dateien so aufgeteilt, checkout.spec.ts mit 8 Tests und vier Dateien mit je 2. Angenommen sind
              die Zeiten: 2 Minuten Einrichten je Maschine, 1 Minute je Test, auf einer Maschine nacheinander.
            </p>
          ),
        },
      ]}
    >
      <div className="tci-box">
        <ol className="tci-shards" aria-label="Maschinen">
          {loads.map((n, i) => (
            <li key={i} data-slow={loads.length > 1 && n + SETUP === wait}>
              <span className="tci-shard-name">{`${i + 1}/${count}`}</span>
              <span className="tci-load" aria-hidden="true">
                <span className="tci-setup" style={{ width: `${(SETUP / (16 + SETUP)) * 100}%` }} />
                <span className="tci-tests" style={{ width: `${(n / (16 + SETUP)) * 100}%` }} />
              </span>
              <span className="tci-num">{n === 0 ? 'leer' : `${n} Tests`}</span>
            </li>
          ))}
        </ol>
        <p className="tci-legend">
          <span data-kind="setup" aria-hidden="true" /> Einrichten
          <span data-kind="tests" aria-hidden="true" /> Tests
        </p>
        <dl className="tci-facts">
          <div>
            <dt>Du wartest</dt>
            <dd>{min(wait)}</dd>
          </div>
          <div>
            <dt>Rechenzeit</dt>
            <dd>{min(cost)}</dd>
          </div>
        </dl>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Nur betroffene Tests ---------- */

type Changed = 'shipping' | 'cart' | 'countries';
type Mode = 'changed' | 'full';
type FileId = 'cart' | 'checkout' | 'countries' | 'discount' | 'shipping';

type Item = { price: number; quantity: number };

/** Der Shop mit dem Fehler, den die gewählte Änderung einbaut */
function shopWith(bug: Changed) {
  const cartTotal = (items: Item[]) => items.reduce((sum, i) => sum + i.price * (bug === 'cart' ? 1 : i.quantity), 0);
  const shippingCost = (total: number) => ((bug === 'shipping' ? total > 5000 : total >= 5000) ? 0 : 499);
  const applyDiscount = (total: number, percent: number) => Math.round((total * (100 - percent)) / 100);
  const checkoutTotal = (items: Item[]) => cartTotal(items) + shippingCost(cartTotal(items));
  const countries = { DE: 499, AT: bug === 'countries' ? 999 : 899 };
  return { cartTotal, shippingCost, applyDiscount, checkoutTotal, countries };
}

/** Was `vitest run --changed` für jede Änderung ausgewählt hat */
const AFFECTED: Record<Changed, readonly FileId[]> = {
  shipping: ['checkout', 'shipping'],
  cart: ['cart', 'checkout'],
  countries: [],
};

const DIFF: Record<Changed, ReactNode> = {
  shipping: <MiniCode lang="text" label="shipping.ts" code={`- return total >= 5000 ? 0 : 499;\n+ return total > 5000 ? 0 : 499;`} />,
  cart: <MiniCode lang="text" label="cart.ts" code={`- sum + i.price * i.quantity\n+ sum + i.price`} />,
  countries: <MiniCode lang="text" label="countries.json" code={`- { "DE": 499, "AT": 899 }\n+ { "DE": 499, "AT": 999 }\n\n// countries.test.ts liest die Datei selbst:\nreadFileSync(new URL('./countries.json', …))`} />,
};

/** Meldung wie im echten Lauf: Vitest schreibt die Null als +0 */
const show = (n: number) => (n === 0 ? '+0' : String(n));

function reportFor(changed: Changed, mode: Mode): TestCase[] {
  const shop = shopWith(changed);
  const all: { file: FileId; name: string; got: number; want: number }[] = [
    { file: 'cart', name: 'multiplies price and quantity', got: shop.cartTotal([{ price: 1299, quantity: 2 }]), want: 2598 },
    { file: 'checkout', name: 'adds shipping to a small order', got: shop.checkoutTotal([{ price: 1299, quantity: 1 }]), want: 1798 },
    { file: 'countries', name: 'ships to Austria', got: shop.countries.AT, want: 899 },
    { file: 'discount', name: 'takes off 10 percent', got: shop.applyDiscount(1999, 10), want: 1799 },
    { file: 'shipping', name: 'ships free from 50 euros', got: shop.shippingCost(5000), want: 0 },
  ];
  return all.map(({ file, name, got, want }) => {
    if (mode === 'changed' && !AFFECTED[changed].includes(file)) return { name, status: 'skip' };
    return got === want ? { name, status: 'pass' } : { name, status: 'fail', message: `expected ${show(got)} to be ${show(want)}` };
  });
}

function changedText(tests: readonly TestCase[], mode: Mode): string {
  const red = tests.some((t) => t.status === 'fail');
  const ran = tests.filter((t) => t.status !== 'skip').length;
  if (mode === 'full') return 'Alle fünf laufen. Der Fehler fällt auf jeden Fall auf, wenn ein Test ihn kennt.';
  if (red) return `${ran} von 5 Tests reichen hier, um den Fehler zu finden.`;
  return 'Vitest findet keinen betroffenen Test und endet mit Erfolg. Der Fehler rutscht durch.';
}

export function ChangedDemo() {
  const [changed, setChanged] = useState<Changed>('shipping');
  const [mode, setMode] = useState<Mode>('changed');
  const tests = reportFor(changed, mode);
  return (
    <MiniPlayground
      title="Betroffene Tests"
      task="Welcher Fehler bleibt unbemerkt?"
      onReset={() => {
        setChanged('shipping');
        setMode('changed');
      }}
      controls={
        <>
          <Segmented
            label="Geänderte Datei"
            value={changed}
            options={[
              { value: 'shipping', label: 'shipping.ts' },
              { value: 'cart', label: 'cart.ts' },
              { value: 'countries', label: 'countries.json' },
            ]}
            onChange={setChanged}
          />
          <Segmented
            label="Lauf"
            value={mode}
            options={[
              { value: 'changed', label: '--changed' },
              { value: 'full', label: 'alle Tests' },
            ]}
            onChange={setMode}
          />
        </>
      }
      result={changedText(tests, mode)}
      details={[
        { label: 'Änderung', content: DIFF[changed] },
        {
          label: 'Hinweis',
          content: (
            <p className="tci-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut, jede Testdatei zeigt einen Test. Welche Dateien --changed auswählt und die Meldungen stammen
              aus echten Läufen mit Vitest 5.1.2. In echt zeigt Vitest die nicht betroffenen Tests gar nicht an.
            </p>
          ),
        },
      ]}
    >
      <TestReport tests={tests} file={mode === 'changed' ? '--changed' : 'alle Tests'} />
    </MiniPlayground>
  );
}
