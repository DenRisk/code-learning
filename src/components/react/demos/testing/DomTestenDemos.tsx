'use client';

import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Select, Slider, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-dom-testen.css';

// Drei Demos zur Lektion „Den DOM testen“. Formular und Messwerte sind echt (Browser des Lesers).
// Was der Test in jsdom ergibt, stammt aus einem Lauf mit Vitest 5.1.2 und jsdom 31.3.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Ergebnis und Meldung stammen aus einem Lauf mit Vitest und jsdom.';

/* ---------- 1. Welche Fehler findet der Test? ---------- */

type BugId = 'none' | 'dead' | 'banner' | 'off';

const BUGS: Record<BugId, { label: string; message?: string; text: ReactNode }> = {
  none: {
    label: 'Keiner',
    text: <>Das Formular funktioniert, und der Test ist grün. So soll es sein.</>,
  },
  dead: {
    label: 'Knopf verschickt nichts',
    message: 'Unable to find an element with the text: 10% off.',
    text: <>Gefunden. Nach dem Klick erscheint kein Rabatt, also wird der Test rot.</>,
  },
  banner: {
    label: 'Banner liegt über dem Knopf',
    text: <>Nicht gefunden. jsdom weiß nicht, wo das Banner liegt. Der Test klickt den Knopf trotzdem an.</>,
  },
  off: {
    label: 'Knopf liegt außerhalb des Bildes',
    text: <>Nicht gefunden. Der Knopf ist im DOM, und wo er liegt, berechnet jsdom nicht.</>,
  },
};

const BUG_OPTIONS = (Object.keys(BUGS) as BugId[]).map((value) => ({ value, label: BUGS[value].label }));

const BUG_CODE = `await user.type(
  screen.getByLabelText('Coupon code'),
  'SAVE10',
);
const button =
  screen.getByRole('button', { name: 'Apply' });
expect(button).toBeVisible();

await user.click(button);
expect(await screen.findByText('10% off'))
  .toBeVisible();`;

function CouponForm({ bug }: { bug: BugId }) {
  const [status, setStatus] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get('code'));
    setStatus(code === 'SAVE10' ? '10% off' : 'Unknown coupon');
  };
  return (
    <form className="tdom-form" onSubmit={submit} lang="en">
      <label className="tdom-label">
        Coupon code
        <input name="code" required defaultValue="SAVE10" autoComplete="off" />
      </label>
      <div className="tdom-slot">
        <button type={bug === 'dead' ? 'button' : 'submit'} className="tdom-apply" data-off={bug === 'off'}>
          Apply
        </button>
        {bug === 'banner' && <div className="tdom-banner">We use cookies</div>}
      </div>
      <p role="status" className="tdom-status">
        {status}
      </p>
    </form>
  );
}

export function FehlerFindenDemo() {
  const [bug, setBug] = useState<BugId>('none');
  const [round, setRound] = useState(0);
  const { message, text } = BUGS[bug];
  return (
    <MiniPlayground
      title="Findet der Test den Fehler?"
      task="Wähle einen Fehler und tippe selbst auf Apply. Merkt der Test es auch?"
      onReset={() => {
        setBug('none');
        setRound(round + 1);
      }}
      controls={<Select label="Eingebauter Fehler" value={bug} options={BUG_OPTIONS} onChange={setBug} />}
      result={text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={BUG_CODE} label="Der Test" /> },
        { label: 'Hinweis', content: <p className="tdom-note">{MODEL}</p> },
      ]}
    >
      <CouponForm key={`${bug}-${round}`} bug={bug} />
      <TestReport tests={[{ name: 'shows the discount', status: message ? 'fail' : 'pass', message }]} file="coupon.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. Layout: echter Browser und jsdom ---------- */

type Box = Pick<HTMLElement, 'scrollWidth' | 'clientWidth'>;

function isCutOff(el: Box): boolean {
  return el.scrollWidth > el.clientWidth;
}

/** Beide Werte sind in jsdom immer 0 (nachgemessen) */
const JSDOM_BOX: Box = { scrollWidth: 0, clientWidth: 0 };

const CUT_CODE = `function isCutOff(el: HTMLElement) {
  return el.scrollWidth > el.clientWidth;
}`;

export function LayoutDemo() {
  const [width, setWidth] = useState(150);
  const [box, setBox] = useState<Box | null>(null);
  const ref = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el) setBox({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
  }, [width]);

  const real = box ? isCutOff(box) : null;
  const fake = isCutOff(JSDOM_BOX);
  const test: TestCase =
    real === null
      ? { name: 'detects cut-off text', status: 'open' }
      : real
        ? { name: 'detects cut-off text', status: fake ? 'pass' : 'fail', message: 'expected false to be true' }
        : { name: 'ignores text that fits', status: fake ? 'fail' : 'pass' };

  return (
    <MiniPlayground
      title="Ist der Text abgeschnitten?"
      task="Ändere die Breite und vergleiche."
      onReset={() => setWidth(150)}
      controls={<Slider label="Breite der Karte" value={width} min={120} max={280} step={10} unit=" px" onChange={setWidth} />}
      result={
        real ? (
          <>Dein Browser merkt es. In jsdom steht 0 gegen 0, also ist der Test rot.</>
        ) : (
          <>Grün, aber nur durch Zufall: In jsdom kommt immer false heraus.</>
        )
      }
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={CUT_CODE} label="Die Funktion" /> },
        {
          label: 'Hinweis',
          content: <p className="tdom-note">Die linke Spalte misst dein Browser gerade selbst. {MODEL}</p>,
        },
      ]}
    >
      <p ref={ref} className="tdom-cut" style={{ width }} lang="en">
        Hand-made mug with a blue glaze
      </p>
      <table className="tdom-table">
        <thead>
          <tr>
            <th scope="col">Wert</th>
            <th scope="col">Dein Browser</th>
            <th scope="col">jsdom</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">scrollWidth</th>
            <td>{box ? box.scrollWidth : '…'}</td>
            <td>{JSDOM_BOX.scrollWidth}</td>
          </tr>
          <tr>
            <th scope="row">clientWidth</th>
            <td>{box ? box.clientWidth : '…'}</td>
            <td>{JSDOM_BOX.clientWidth}</td>
          </tr>
          <tr>
            <th scope="row">isCutOff</th>
            <td>{real === null ? '…' : String(real)}</td>
            <td>{String(fake)}</td>
          </tr>
        </tbody>
      </table>
      <TestReport tests={[test]} file="Testlauf mit jsdom" />
    </MiniPlayground>
  );
}

/* ---------- 3. DOM zwischen Tests leeren ---------- */

const TESTS = ['shows the discount', 'rejects an unknown coupon'] as const;

/** Spielt die Datei durch. body enthält die Formulare als Namen des Tests, der sie eingehängt hat. */
function runFile(cleanup: boolean, onlySecond: boolean): { tests: TestCase[]; body: string[] } {
  let body: string[] = [];
  const tests = TESTS.map((name, i): TestCase => {
    if (onlySecond && i === 0) return { name, status: 'skip' };
    if (cleanup) body = [];
    body = [...body, `Test ${i + 1}`];
    // getByRole verlangt genau einen Treffer
    return body.length === 1
      ? { name, status: 'pass' }
      : { name, status: 'fail', message: 'Found multiple elements with the role "button" and name "Apply"' };
  });
  return { tests, body };
}

const CLEAN_CODE = `beforeEach(() => {
  document.body.replaceChildren();
});

test('rejects an unknown coupon', async () => {
  const root = document.createElement('div');
  document.body.append(root);
  mountCoupon(root, check);
  // … tippen, dann den Knopf suchen:
  screen.getByRole('button', { name: 'Apply' });
});`;

export function DomLeerenDemo() {
  const [cleanup, setCleanup] = useState(false);
  const [only, setOnly] = useState(false);
  const { tests, body } = runFile(cleanup, only);
  const red = tests.some((t) => t.status === 'fail');
  return (
    <MiniPlayground
      title="Wer steht noch im DOM?"
      task="Lass erst nur Test 2 laufen, dann beide. Schalte danach das Leeren ein."
      onReset={() => {
        setCleanup(false);
        setOnly(false);
      }}
      controls={
        <>
          <Toggle label="body vor jedem Test leeren" checked={cleanup} onChange={setCleanup} />
          <Toggle label="Nur Test 2 laufen lassen" checked={only} onChange={setOnly} />
        </>
      }
      result={
        red ? (
          <>Test 2 findet zwei Knöpfe. Der erste gehört noch Test 1.</>
        ) : cleanup ? (
          <>Test 2 findet nur seinen eigenen Knopf, egal was vorher lief.</>
        ) : (
          <>Allein ist Test 2 grün, denn vor ihm hat niemand etwas in den DOM gehängt.</>
        )
      }
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={CLEAN_CODE} label="Leeren und Test 2" /> },
        { label: 'Hinweis', content: <p className="tdom-note">{MODEL}</p> },
      ]}
    >
      <div className="tdom-body">
        <p className="tdom-body-title">
          <code>document.body</code>, während Test 2 läuft
        </p>
        <ul>
          {body.map((owner) => (
            <li key={owner} data-old={owner === 'Test 1'}>
              <code>&lt;form&gt;</code>
              <span>{owner === 'Test 1' ? 'von Test 1 übrig' : 'von Test 2'}</span>
            </li>
          ))}
        </ul>
      </div>
      <TestReport tests={tests} file="coupon.test.ts" />
    </MiniPlayground>
  );
}
