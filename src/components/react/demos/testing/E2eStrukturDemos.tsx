'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-e2e-struktur.css';

// Zwei Demos zur Lektion „Login, Testdaten und Struktur“. Ein kleiner Shop läuft hier als Funktion,
// daraus ergibt sich Grün oder Rot. Alle Kombinationen und Meldungen stammen aus Läufen mit Playwright 1.66.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Playwright übernommen und gekürzt.';

const message = (...lines: string[]) => (
  <>
    {lines.map((l) => (
      <span key={l} className="tstr-msg-line">
        {l}
      </span>
    ))}
  </>
);

/* ---------- 1. Zwei Tests, welches Konto? ---------- */

type AccountMode = 'shared' | 'worker' | 'test';
type Files = '1' | '2';

interface Account {
  name: string;
  orders: number;
}

/** Test 1 bestellt immer zuerst, Test 2 schaut danach nach. Zwei Dateien laufen in zwei Workern, eine Datei in einem. */
function runAccounts(mode: AccountMode, files: Files): { tests: TestCase[]; accounts: Account[] } {
  const accounts = new Map<string, Account>();
  const accountFor = (test: number) => {
    const worker = files === '1' ? 1 : test;
    const name = mode === 'shared' ? 'kim' : mode === 'worker' ? `Konto Worker ${worker}` : `Konto Test ${test}`;
    const account = accounts.get(name) ?? { name, orders: 0 };
    accounts.set(name, account);
    return account;
  };

  const first = accountFor(1);
  first.orders += 1;
  const listsOrder = first.orders === 1;
  const second = accountFor(2);
  const isEmpty = second.orders === 0;

  return {
    accounts: [...accounts.values()],
    tests: [
      { name: '1. lists a new order', status: listsOrder ? 'pass' : 'fail' },
      {
        name: '2. greets new customers',
        status: isEmpty ? 'pass' : 'fail',
        message: isEmpty ? undefined : message("Locator: getByText('No orders yet')", 'Error: element(s) not found'),
      },
    ],
  };
}

const TESTS_CODE = `test('lists a new order', async ({ page }) => {
  await createOrder(page, email);
  await page.goto('/account');
  await expect(page.getByRole('listitem'))
    .toHaveCount(1);
});

test('greets new customers', async ({ page }) => {
  await page.goto('/account');
  await expect(page.getByText('No orders yet'))
    .toBeVisible();
});`;

export function KontoDemo() {
  const [mode, setMode] = useState<AccountMode>('shared');
  const [files, setFiles] = useState<Files>('1');
  const { tests, accounts } = runAccounts(mode, files);
  let text: ReactNode;
  if (mode === 'shared') text = <>Beide benutzen kim. Test 2 findet die Bestellung aus Test 1.</>;
  else if (mode === 'test') text = <>Jeder Test hat sein eigenes Konto. Dateien und Reihenfolge sind egal.</>;
  else if (files === '2') text = <>Grün, weil jede Datei ihren eigenen Worker hat. Mit nur einem Worker wäre Test 2 rot.</>;
  else text = <>Beide Tests laufen im selben Worker, also mit demselben Konto.</>;
  return (
    <MiniPlayground
      title="Zwei Tests, welches Konto?"
      task="Test 1 bestellt, Test 2 erwartet ein leeres Konto. Wann ist er grün?"
      onReset={() => {
        setMode('shared');
        setFiles('1');
      }}
      controls={
        <>
          <Segmented
            label="Konto"
            value={mode}
            options={[
              { value: 'shared', label: 'gemeinsam' },
              { value: 'worker', label: 'pro Worker' },
              { value: 'test', label: 'pro Test' },
            ]}
            onChange={setMode}
          />
          <Segmented
            label="Die Tests stehen in"
            value={files}
            options={[
              { value: '1', label: 'einer Datei' },
              { value: '2', label: 'zwei Dateien' },
            ]}
            onChange={setFiles}
          />
        </>
      }
      result={text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={TESTS_CODE} label="Beide Tests" /> },
        { label: 'Hinweis', content: <p className="tstr-note">{MODEL} Zwei Worker sind frei. Fest eingebaut ist, dass Test 1 schneller ist als Test 2.</p> },
      ]}
    >
      <div className="tstr-stack">
        <TestReport tests={tests} file={files === '1' ? 'account.spec.ts' : 'zwei Dateien'} />
        <div className="tstr-server">
          <ul className="tstr-accounts" aria-label="Konten auf dem Server">
            {accounts.map((a) => (
              <li key={a.name}>
                <span className="tstr-name">{`Server: ${a.name}`}</span>
                <span>{a.orders === 1 ? '1 Bestellung' : 'leer'}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Echtes Backend oder page.route? ---------- */

type Bug = 'none' | 'server' | 'page';
interface Reply {
  status: number;
  id?: number;
}

const ERROR_TEXT = 'Something went wrong. Please try again.';

/** Der Server: vergibt eine Nummer und merkt sie sich, oder lehnt alles ab */
function createServer(bug: Bug) {
  const orders: number[] = [];
  return {
    order(): Reply {
      if (bug === 'server') return { status: 500 };
      orders.push(1001);
      return { status: 201, id: 1001 };
    },
    heading: (url: string) => (orders.some((id) => url === `/orders/${id}`) ? 'Thank you' : 'Not found'),
  };
}

/** Die Kasse: geht nach einer Bestellung zur Bestätigung, sonst zeigt sie einen Fehler */
function checkout(send: () => Reply, bug: Bug) {
  const reply = send();
  if (reply.status < 300) return { url: `/orders/${reply.id}`, alert: '' };
  return { url: '/checkout', alert: bug === 'page' ? '' : ERROR_TEXT };
}

function runOrders(bug: Bug): { real: TestCase[]; replaced: TestCase[] } {
  const server = createServer(bug);
  const thanks = server.heading(checkout(server.order, bug).url) === 'Thank you';
  const opened = checkout(() => ({ status: 201, id: 7 }), bug).url === '/orders/7';
  const shown = checkout(() => ({ status: 500 }), bug).alert === ERROR_TEXT;
  return {
    real: [
      {
        name: 'places an order',
        status: thanks ? 'pass' : 'fail',
        message: thanks ? undefined : message("Locator: getByRole('heading', { name: 'Thank you' })", 'Error: element(s) not found'),
      },
    ],
    replaced: [
      { name: 'opens the confirmation page', status: opened ? 'pass' : 'fail' },
      {
        name: 'shows an error when the order fails',
        status: shown ? 'pass' : 'fail',
        message: shown ? undefined : message(`Expected: "${ERROR_TEXT}"`, 'Received: ""'),
      },
    ],
  };
}

const ROUTE_CODE = `// opens the confirmation page
await page.route('**/api/orders', (route) =>
  route.fulfill({ status: 201, json: { id: 7 } }),
);
// … bestellen
await expect(page).toHaveURL('/orders/7');

// shows an error when the order fails
await page.route('**/api/orders', (route) =>
  route.fulfill({ status: 500 }),
);
// … bestellen
await expect(page.getByRole('alert'))
  .toHaveText('${ERROR_TEXT}');`;

const BUG_TEXT: Record<Bug, string> = {
  none: 'Alles grün. Welcher Test beweist, dass eine Bestellung wirklich ankommt?',
  server: 'Niemand kann bestellen. Das merkt nur der Test mit dem echten Backend.',
  page: 'Das merkt nur der Test, der einen Status 500 vorspielt.',
};

export function ErsetzenDemo() {
  const [bug, setBug] = useState<Bug>('none');
  const { real, replaced } = runOrders(bug);
  return (
    <MiniPlayground
      title="Wer merkt den Fehler?"
      task="Baue einen Fehler ein. Überlege vorher, welcher Test rot wird."
      onReset={() => setBug('none')}
      controls={
        <Select
          label="Eingebauter Fehler"
          value={bug}
          options={[
            { value: 'none', label: 'keiner' },
            { value: 'server', label: 'Server lehnt jede Bestellung ab' },
            { value: 'page', label: 'Seite zeigt keine Fehlermeldung' },
          ]}
          onChange={setBug}
        />
      }
      result={BUG_TEXT[bug]}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={ROUTE_CODE} label="Ersetzte Antworten" /> },
        { label: 'Hinweis', content: <p className="tstr-note">{MODEL}</p> },
      ]}
    >
      <div className="tstr-stack">
        <TestReport tests={real} label="Echtes Backend" />
        <TestReport tests={replaced} label="Antwort ersetzt" />
      </div>
    </MiniPlayground>
  );
}
