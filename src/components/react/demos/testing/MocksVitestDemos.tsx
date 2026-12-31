'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-mocks-vitest.css';

// Drei Demos zur Lektion „Mocks mit Vitest“. placeOrder läuft wirklich, die Mocks sind ein kleiner Nachbau
// von vi.fn und vi.spyOn. Verhalten und Meldungen sind mit Vitest 5.1.2 nachgemessen, Meldungen gekürzt.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';

/* ---------- Kleiner Nachbau von vi.fn ---------- */

type Fn = (...args: never[]) => unknown;

/** Merkt sich Aufrufe und Antwort. original: Funktion, die ohne festgelegte Antwort läuft */
function createMock<T extends Fn>(original?: T) {
  let calls: unknown[][] = [];
  let answer: { value: unknown } | undefined;
  const fn = (...args: unknown[]) => {
    calls.push(args);
    if (answer) return answer.value;
    return original?.(...(args as never[]));
  };
  return {
    fn: fn as unknown as T,
    calls: () => calls,
    returns: (value: unknown) => {
      answer = { value };
    },
    clear: () => {
      calls = [];
    },
    reset: () => {
      calls = [];
      answer = undefined;
    },
  };
}

/* ---------- 1. Was der Mock notiert ---------- */

type Order = { id: string; email: string; total: number };
type Deps = {
  payment: { charge(amount: number): Promise<{ ok: boolean }> };
  mailer: { send(to: string, text: string): Promise<void> };
  orders: { save(order: Order): Promise<void> };
};
type Bug = 'none' | 'amount' | 'twice' | 'unchecked';

const ORDER: Order = { id: 'A1', email: 'kim@example.com', total: 2598 };
const MAIL = [ORDER.email, `Order ${ORDER.id} confirmed`];

/** Die Funktion aus der Lektion. bug baut an genau einer Stelle einen Fehler ein */
async function placeOrder(order: Order, { payment, mailer, orders }: Deps, bug: Bug): Promise<'paid' | 'declined'> {
  const amount = bug === 'amount' ? 2500 : order.total;
  const result = await payment.charge(amount);
  if (bug === 'twice') await payment.charge(amount);
  if (!result.ok && bug !== 'unchecked') return 'declined';
  await orders.save(order);
  await mailer.send(order.email, `Order ${order.id} confirmed`);
  return 'paid';
}

interface OrderRun {
  ok: boolean;
  bug: Bug;
  charge: unknown[][];
  send: unknown[][];
}

async function runOrder(ok: boolean, bug: Bug): Promise<OrderRun> {
  const charge = createMock<Deps['payment']['charge']>();
  const save = createMock<Deps['orders']['save']>();
  const send = createMock<Deps['mailer']['send']>();
  charge.returns(Promise.resolve({ ok }));
  await placeOrder(ORDER, { payment: { charge: charge.fn }, orders: { save: save.fn }, mailer: { send: send.fn } }, bug);
  return { ok, bug, charge: charge.calls(), send: send.calls() };
}

const sameArgs = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

function testsFor(run: OrderRun): TestCase[] {
  const amountOk = run.charge.some((c) => sameArgs(c, [ORDER.total]));
  const onceOk = run.charge.length === 1;
  const mailOk = run.ok ? run.send.some((c) => sameArgs(c, MAIL)) : run.send.length === 0;
  return [
    {
      name: 'charges the order total',
      status: amountOk ? 'pass' : 'fail',
      message: amountOk ? undefined : 'expected "vi.fn()" to be called with arguments: [ 2598 ]',
    },
    {
      name: 'charges only once',
      status: onceOk ? 'pass' : 'fail',
      message: onceOk ? undefined : `expected "vi.fn()" to be called 1 times, but got ${run.charge.length} times`,
    },
    {
      name: run.ok ? 'sends a confirmation' : 'sends no mail when declined',
      status: mailOk ? 'pass' : 'fail',
      message: mailOk ? undefined : 'expected "vi.fn()" to not be called at all, …',
    },
  ];
}

const BUGS: { value: Bug; label: string }[] = [
  { value: 'none', label: 'keiner' },
  { value: 'amount', label: 'falscher Betrag' },
  { value: 'twice', label: 'bucht doppelt ab' },
  { value: 'unchecked', label: 'prüft die Zahlung nicht' },
];

function orderText({ ok, bug }: OrderRun): ReactNode {
  if (bug === 'amount') return <>Der Mock hat 2500 notiert, erwartet war 2598.</>;
  if (bug === 'twice')
    return (
      <>Der Betrag stimmt in beiden Aufrufen. Erst die Anzahl verrät den Fehler.</>
    );
  if (bug === 'unchecked')
    return ok ? (
      <>Alles grün, obwohl der Fehler drin ist. Lass die Zahlung ablehnen.</>
    ) : (
      <>Abgelehnt, und trotzdem geht eine Mail raus.</>
    );
  return ok ? <>Bezahlt und Mail verschickt: Jeder Mock hat einen Aufruf notiert.</> : <>Nach der Ablehnung geht keine Mail raus. Die Liste von send bleibt leer.</>;
}

/** Der Mailtext ist für die schmale Zeile gekürzt */
const showArg = (v: unknown) => (typeof v === 'string' ? `'${v.startsWith('Order') ? 'Order …' : v}'` : String(v));
const showCalls = (calls: unknown[][]) => (calls.length ? `[${calls.map((c) => `[${c.map(showArg).join(', ')}]`).join(', ')}]` : '[]');

const CALLS_CODE = `expect(charge).toHaveBeenCalledWith(2598);
expect(charge).toHaveBeenCalledTimes(1);

// bezahlt
expect(send).toHaveBeenCalledWith(
  'kim@example.com',
  'Order A1 confirmed',
);
// abgelehnt
expect(send).not.toHaveBeenCalled();`;

export function AufrufeDemo() {
  const [declined, setDeclined] = useState(false);
  const [bug, setBug] = useState<Bug>('none');
  const [run, setRun] = useState<OrderRun | null>(null);

  useEffect(() => {
    let active = true;
    void runOrder(!declined, bug).then((r) => {
      if (active) setRun(r);
    });
    return () => {
      active = false;
    };
  }, [declined, bug]);

  const rows: [string, unknown[][] | undefined][] = [
    ['charge', run?.charge],
    ['send', run?.send],
  ];
  return (
    <MiniPlayground
      title="Was hat der Mock notiert?"
      task="Bau einen Fehler ein. Welcher Test findet ihn?"
      onReset={() => {
        setDeclined(false);
        setBug('none');
      }}
      controls={
        <>
          <Select label="Fehler in placeOrder" value={bug} options={BUGS} onChange={setBug} />
          <Toggle label="Zahlung wird abgelehnt" checked={declined} onChange={setDeclined} />
        </>
      }
      result={run ? orderText(run) : 'Der Test läuft gleich.'}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={CALLS_CODE} label="Die Prüfungen" /> },
        { label: 'Hinweis', content: <p className="tmock-note">{MODEL}</p> },
      ]}
    >
      <p className="tmock-label">
        Inhalt von <code>mock.calls</code>
      </p>
      <dl className="tmock-calls">
        {rows.map(([name, calls]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{calls ? showCalls(calls) : '…'}</dd>
          </div>
        ))}
      </dl>
      {run && <TestReport tests={testsFor(run)} file="order.test.ts" />}
    </MiniPlayground>
  );
}

/* ---------- 2. Warum vi.mock vor allem anderen läuft ---------- */

type Declared = 'const' | 'hoisted';

interface Step {
  code: string;
  text: string;
  state?: 'error' | 'skipped';
}

const STEPS: Record<Declared, Step[]> = {
  const: [
    { code: "vi.mock('./mailer', …)", text: 'Vitest merkt sich den Ersatz.' },
    { code: "import … from './confirm'", text: 'confirm.ts lädt ./mailer. Der Ersatz wird gebaut und braucht send.', state: 'error' },
    { code: 'const send = vi.fn()', text: 'Wird nicht mehr erreicht.', state: 'skipped' },
  ],
  hoisted: [
    { code: 'vi.hoisted(() => ({ send: vi.fn() }))', text: 'send entsteht zuerst.' },
    { code: "vi.mock('./mailer', …)", text: 'Vitest merkt sich den Ersatz.' },
    { code: "import … from './confirm'", text: 'confirm.ts lädt ./mailer. Der Ersatz wird gebaut, send ist da.' },
  ],
};

const HOIST_CODE: Record<Declared, string> = {
  const: `import { confirmOrder } from './confirm';

const send = vi.fn();
vi.mock('./mailer', () => ({
  sendMail: send,
  confirmationText: () => 'Thank you',
}));`,
  hoisted: `import { confirmOrder } from './confirm';

const { send } = vi.hoisted(() => ({
  send: vi.fn(),
}));
vi.mock('./mailer', () => ({
  sendMail: send,
  confirmationText: () => 'Thank you',
}));`,
};

export function HoistingDemo() {
  const [declared, setDeclared] = useState<Declared>('const');
  const steps = STEPS[declared];
  const broken = steps.some((s) => s.state === 'error');
  return (
    <MiniPlayground
      title="Was läuft zuerst?"
      task="Lege send auf zwei Arten an."
      onReset={() => setDeclared('const')}
      controls={
        <Segmented
          label="send entsteht mit"
          value={declared}
          options={[
            { value: 'const', label: 'const' },
            { value: 'hoisted', label: 'vi.hoisted' },
          ]}
          onChange={setDeclared}
        />
      }
      result={
        broken ? (
          <>Die Datei bricht beim Laden ab. Kein Test darin läuft.</>
        ) : (
          <>
            <code>vi.hoisted</code> wandert mit nach oben. Deshalb gibt es <code>send</code> rechtzeitig.
          </>
        )
      }
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={HOIST_CODE[declared]} label="So steht es in der Datei" /> },
        { label: 'Hinweis', content: <p className="tmock-note">{MODEL}</p> },
      ]}
    >
      <ol className="tmock-steps">
        {steps.map((s, i) => (
          <li key={s.code} data-state={s.state}>
            <span className="tmock-num">{i + 1}.</span>
            <span className="tmock-step">
              <code>{s.code}</code>
              <span>{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <TestReport
        tests={[
          {
            name: 'mails the customer',
            status: broken ? 'open' : 'pass',
            message: broken ? "ReferenceError: Cannot access 'send' before initialization" : undefined,
          },
        ]}
        file="confirm.test.ts"
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Was der zweite Test noch vom ersten sieht ---------- */

type Setting = 'default' | 'off' | 'reset' | 'restore';

const SETTINGS: { value: Setting; label: string }[] = [
  { value: 'default', label: 'Standard in Vitest 5' },
  { value: 'off', label: 'clearMocks: false' },
  { value: 'reset', label: 'mockReset: true' },
  { value: 'restore', label: 'restoreMocks: true' },
];

const shippingCost = (total: number) => (total >= 5000 ? 0 : 499);

/** Test 1 setzt Antworten und ruft auf, dann räumt Vitest je nach Einstellung auf, dann schaut Test 2 */
function runTwoTests(setting: Setting) {
  const charge = createMock<(amount: number) => unknown>();
  const spy = createMock(shippingCost);
  const shop = { shippingCost: spy.fn };

  charge.returns('{ ok: false }');
  spy.returns(0);
  charge.fn(2598);
  shop.shippingCost(2598);

  if (setting !== 'off') {
    charge.clear();
    spy.clear();
  }
  if (setting === 'reset') {
    charge.reset();
    spy.reset();
  }
  if (setting === 'restore') shop.shippingCost = shippingCost;

  const calls = charge.calls().length;
  return { calls, answer: String(charge.fn(2598)), cost: shop.shippingCost(1000) };
}

const RESET_TEXT: Record<Setting, ReactNode> = {
  default: <>Die Aufrufe sind weg, die Antworten nicht. Der Versand kostet weiter 0.</>,
  off: <>Alles bleibt stehen, auch die alten Aufrufe. Das war vor Vitest 5 der Standard.</>,
  reset: <>Aufrufe und Antworten sind weg. Der Spy läuft wieder mit der echten Funktion.</>,
  restore: (
    <>
      Die echte Funktion ist zurück. Der Mock aus <code>vi.fn</code> behält aber seine Antwort.
    </>
  ),
};

const RESET_CODE = `const charge = vi.fn();

test('declined, free shipping', () => {
  charge.mockResolvedValue({ ok: false });
  vi.spyOn(shop, 'shippingCost')
    .mockReturnValue(0);
  charge(2598);
  // …
});

// Danach läuft Test 2:
expect(charge).not.toHaveBeenCalled();
expect(shop.shippingCost(1000)).toBe(499);`;

export function ZuruecksetzenDemo() {
  const [setting, setSetting] = useState<Setting>('default');
  const { calls, answer, cost } = runTwoTests(setting);
  const tests: TestCase[] = [
    {
      name: 'starts without calls',
      status: calls === 0 ? 'pass' : 'fail',
      message: calls === 0 ? undefined : `expected "vi.fn()" to not be called at all, but actually been called ${calls} times`,
    },
    {
      name: 'charges shipping below 50 euros',
      status: cost === 499 ? 'pass' : 'fail',
      message: cost === 499 ? undefined : 'expected +0 to be 499',
    },
  ];
  return (
    <MiniPlayground
      title="Was bleibt von Test 1?"
      task="Wähle, wie Vitest vor Test 2 aufräumt."
      onReset={() => setSetting('default')}
      controls={<Select label="Einstellung" value={setting} options={SETTINGS} onChange={setSetting} />}
      result={RESET_TEXT[setting]}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={RESET_CODE} label="Die Tests" /> },
        { label: 'Hinweis', content: <p className="tmock-note">{MODEL}</p> },
      ]}
    >
      <Facts
        items={[
          { label: 'Alte Aufrufe von charge', value: String(calls) },
          { label: 'charge antwortet', value: answer },
          { label: 'shippingCost(1000)', value: String(cost) },
        ]}
      />
      <TestReport tests={tests} label="Zweiter Test" />
    </MiniPlayground>
  );
}
