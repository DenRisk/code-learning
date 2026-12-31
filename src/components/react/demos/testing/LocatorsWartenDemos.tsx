'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import { Select, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-locators-warten.css';

// Zwei Demos zur Lektion „Locators und automatisches Warten“. Die Meldungen stammen aus Läufen mit Playwright 1.66
// und Chromium, gekürzt. Treffer und Prüfungen misst die Demo an den echten Elementen auf dieser Seite.

/* ---------- 1. Welcher Knopf ist gemeint? ---------- */

type LocatorId = 'role' | 'nth' | 'css' | 'filter' | 'testid';

interface LocatorCase {
  label: string;
  code: string;
  find: (root: HTMLElement) => HTMLButtonElement[];
}

const addButtons = (root: Element) => [...root.querySelectorAll('button')].filter((b) => b.textContent === 'Add to cart');

const LOCATORS: Record<LocatorId, LocatorCase> = {
  role: {
    label: 'Rolle: Knopf „Add to cart“',
    code: "page.getByRole('button',\n  { name: 'Add to cart' })",
    find: addButtons,
  },
  nth: {
    label: 'Rolle, davon der zweite: nth(1)',
    code: "page.getByRole('button',\n  { name: 'Add to cart' }).nth(1)",
    find: (root) => addButtons(root).slice(1, 2),
  },
  css: {
    label: 'CSS: li:nth-child(2) > button',
    code: "page.locator(\n  'li:nth-child(2) > button')",
    find: (root) => [...root.querySelectorAll<HTMLButtonElement>('li:nth-child(2) > button')],
  },
  filter: {
    label: 'Zeile mit „Poster“, darin der Knopf',
    code: "page.getByRole('listitem')\n  .filter({ hasText: 'Poster' }).getByRole('button')",
    find: (root) => [...root.querySelectorAll('li')].filter((li) => li.textContent?.toLowerCase().includes('poster')).flatMap(addButtons),
  },
  testid: {
    label: 'Test-ID: add-poster',
    code: "page.getByTestId('add-poster')",
    find: (root) => [...root.querySelectorAll<HTMLButtonElement>('[data-testid="add-poster"]')],
  },
};

const LOCATOR_OPTIONS = (Object.keys(LOCATORS) as LocatorId[]).map((value) => ({ value, label: LOCATORS[value].label }));

const demoTest = (id: LocatorId) => `await ${LOCATORS[id].code}
  .click();
await expect(page.getByRole('status'))
  .toHaveText('Poster added');`;

export function LocatorDemo() {
  const [id, setId] = useState<LocatorId>('role');
  const [rebuilt, setRebuilt] = useState(false);
  const [hits, setHits] = useState<string[] | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const items = rebuilt ? ['Sticker', 'Mug', 'Poster'] : ['Mug', 'Poster', 'Notebook'];

  // Der Locator sucht in der Liste, die gerade gerendert ist
  useLayoutEffect(() => {
    const root = listRef.current;
    if (root) setHits(LOCATORS[id].find(root).map((b) => b.closest('li')?.dataset.name ?? ''));
  }, [id, rebuilt]);

  const name = 'adds the poster';
  let test: TestCase = { name, status: 'open' };
  let result: ReactNode = '';
  if (hits && hits.length > 1) {
    test = { name, status: 'fail', message: `strict mode violation: … resolved to ${hits.length} elements` };
    result = <>{hits.length} Treffer. Playwright rät nicht, sondern bricht sofort ab.</>;
  } else if (hits && hits.length === 0) {
    test = { name, status: 'fail', message: 'Timeout 500ms exceeded. … waiting for locator(…)' };
    result = <>Kein Treffer mehr: Um den Knopf liegt jetzt ein div.</>;
  } else if (hits && hits[0] !== 'Poster') {
    test = { name, status: 'fail', message: `Expected: "Poster added" Received: "${hits[0]} added"` };
    result = <>Falscher Artikel. Der Klick ging durch, erst die Prüfung danach merkt es.</>;
  } else if (hits) {
    test = { name, status: 'pass' };
    const why: Record<LocatorId, ReactNode> = {
      role: '',
      nth: <>Grün, aber nur, weil das Poster gerade an zweiter Stelle steht.</>,
      css: <>Grün. Der Selektor hängt aber am Aufbau der Seite.</>,
      filter: <>Grün. Der Locator findet die Zeile mit dem Poster, egal wo sie steht.</>,
      testid: <>Grün. Ob der Knopf richtig beschriftet ist, prüft die ID aber nicht.</>,
    };
    result = why[id];
  }

  return (
    <MiniPlayground
      title="Welcher Knopf ist gemeint?"
      task="Der Test soll das Poster kaufen. Baue die Seite um."
      onReset={() => {
        setId('role');
        setRebuilt(false);
      }}
      controls={
        <>
          <Select label="Locator" value={id} options={LOCATOR_OPTIONS} onChange={setId} />
          <Toggle label="Umbau: neuer Artikel, neues div" checked={rebuilt} onChange={setRebuilt} />
        </>
      }
      result={result}
      details={[
        { label: 'Test', content: <MiniCode lang="text" code={demoTest(id)} label="Der Test" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tloc-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Die Treffer sucht dein Browser gerade selbst, die Meldungen sind aus echten Läufen gekürzt.
            </p>
          ),
        },
      ]}
    >
      {/* Nur Anschauung: Der Test klickt, nicht der Leser. Was getroffen wird, steht im Ergebnis. */}
      <ul ref={listRef} className="tloc-list" lang="en" inert>
        {items.map((item) => {
          const button = (
            <button type="button" className="tloc-btn" data-testid={`add-${item.toLowerCase()}`}>
              Add to cart
            </button>
          );
          return (
            <li key={item} data-name={item} data-hit={hits?.includes(item) ?? false}>
              <span className="tloc-item">{item}</span>
              <span className="tloc-hit" lang="de">
                {hits?.includes(item) ? 'Treffer' : ''}
              </span>
              {rebuilt ? <div>{button}</div> : button}
            </li>
          );
        })}
      </ul>
      <TestReport tests={[test]} file="cart.spec.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. Was vor dem Klick geprüft wird ---------- */

type Obstacle = 'disabled' | 'banner' | 'moving' | 'inert' | 'none';
type Phase = 'idle' | 'running' | 'pass' | 'fail';
type CheckId = 'visible' | 'stable' | 'enabled' | 'inert' | 'events';
/** null: noch nicht dran. Ob der Klick ankommt, prüft Playwright erst, wenn die anderen vier stimmen. */
type Checks = Record<CheckId, boolean | null>;

const OBSTACLES: Record<Obstacle, { label: string; hint: string }> = {
  disabled: { label: 'Knopf ist gesperrt', hint: 'gesperrt' },
  banner: { label: 'Banner liegt darüber', hint: 'verdeckt' },
  moving: { label: 'Knopf bewegt sich', hint: 'in Bewegung' },
  inert: { label: 'Bereich ist inert', hint: 'inert' },
  none: { label: 'Nichts', hint: '' },
};
const OBSTACLE_OPTIONS = (Object.keys(OBSTACLES) as Obstacle[]).map((value) => ({ value, label: OBSTACLES[value].label }));

const CHECKS: { id: CheckId; label: string }[] = [
  { id: 'visible', label: 'sichtbar' },
  { id: 'stable', label: 'ruhig' },
  { id: 'enabled', label: 'aktiv' },
  { id: 'inert', label: 'nicht inert' },
  { id: 'events', label: 'bekommt den Klick ab' },
];

const LIMIT = 3000;
const GONE_AFTER = 1200;
const RETRY = [0, 20, 100, 100, 500]; // Pausen zwischen den Versuchen wie im Call Log, danach immer 500 ms

const reasonOf = (c: Checks) => {
  if (!c.visible) return 'element is not visible';
  if (!c.inert) return 'element is inert';
  if (!c.enabled) return 'element is not enabled';
  if (!c.stable) return 'element is not stable';
  return '<div>Cookies</div> intercepts pointer events';
};

const clickCode = `await page
  .getByRole('button', { name: 'Place order' })
  .click({ timeout: 3000 });
await expect(page.getByText('Order placed'))
  .toBeVisible();`;

const nextFrame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));
const sleep = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));

export function KlickDemo() {
  const [obstacle, setObstacle] = useState<Obstacle>('disabled');
  const [forever, setForever] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [gone, setGone] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const [checks, setChecks] = useState<Checks | null>(null);
  const [tries, setTries] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const run = useRef(0); // Jeder Start und jeder Abbruch zählt hoch, alte Läufe hören dann auf
  const goneRef = useRef(false);

  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );

  const clear = () => {
    run.current++;
    goneRef.current = false;
    setPhase('idle');
    setGone(false);
    setOrdered(false);
    setChecks(null);
    setTries(0);
  };

  /** Die fünf Prüfungen am echten Knopf */
  const measure = async (): Promise<Checks | null> => {
    await nextFrame(); // Nach „Test starten“ ist der Knopf erst jetzt wieder da
    const button = buttonRef.current;
    if (!button) return null;
    const a = button.getBoundingClientRect();
    await nextFrame();
    const b = button.getBoundingClientRect();
    const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    const blocked = obstacle === 'banner' && !goneRef.current;
    const slides = obstacle === 'moving' && !goneRef.current;
    const first = {
      visible: b.width > 0 && b.height > 0 && getComputedStyle(button).visibility !== 'hidden',
      // Bei reduzierter Bewegung steht der Knopf still, das Hindernis gilt trotzdem
      stable: !slides && a.x === b.x && a.y === b.y,
      enabled: !button.matches(':disabled'),
      inert: !button.closest('[inert]'),
    };
    if (!Object.values(first).every(Boolean)) return { ...first, events: null };
    // Ist die Demo aus dem Bild gescrollt, liefert der Browser kein Element der Demo. Playwright würde vorher hinscrollen.
    return { ...first, events: hit && stageRef.current?.contains(hit) ? button.contains(hit) : !blocked };
  };

  const start = async () => {
    clear();
    const me = run.current;
    const alive = () => run.current === me;
    setPhase('running');
    const begin = performance.now();
    if (!forever && obstacle !== 'none')
      void sleep(GONE_AFTER).then(() => {
        if (!alive()) return;
        goneRef.current = true;
        setGone(true);
      });
    for (let n = 1; ; n++) {
      const found = await measure();
      if (!alive() || !found) return;
      setChecks(found);
      setTries(n);
      if (Object.values(found).every(Boolean)) {
        setOrdered(true);
        setPhase('pass');
        return;
      }
      const left = LIMIT - (performance.now() - begin);
      await sleep(Math.min(RETRY[n - 1] ?? 500, Math.max(left, 0)));
      if (!alive()) return;
      if (performance.now() - begin >= LIMIT) {
        setPhase('fail');
        return;
      }
    }
  };

  const active = obstacle !== 'none' && !gone;
  const info = OBSTACLES[obstacle];
  const test: TestCase = {
    name: 'places the order',
    status: phase === 'pass' ? 'pass' : phase === 'fail' ? 'fail' : 'open',
    message: phase === 'fail' && checks ? reasonOf(checks) : undefined,
  };

  let result: ReactNode = 'Noch nicht gelaufen.';
  if (phase === 'running') result = 'Playwright prüft und wartet …';
  else if (phase === 'fail') result = <>Rot: nach 3 Sekunden noch {info.hint}.</>;
  else if (phase === 'pass')
    result = tries === 1 ? <>Alles passte beim ersten Versuch, also sofort geklickt.</> : <>Geklickt nach {tries} Versuchen, sobald das Hindernis weg war.</>;

  const button = (
    <button
      ref={buttonRef}
      type="button"
      tabIndex={-1}
      className="tloc-order"
      disabled={obstacle === 'disabled' && active}
      data-moving={obstacle === 'moving' && active}
    >
      Place order
    </button>
  );

  return (
    <MiniPlayground
      title="Was hält den Klick auf?"
      task="Wähle ein Hindernis und starte den Test."
      onReset={() => {
        clear();
        setObstacle('disabled');
        setForever(false);
      }}
      controls={
        <>
          <Select
            label="Hindernis"
            value={obstacle}
            options={OBSTACLE_OPTIONS}
            onChange={(v) => {
              clear();
              setObstacle(v);
            }}
          />
          <Toggle
            label="Das Hindernis verschwindet nie"
            checked={forever}
            onChange={(v) => {
              clear();
              setForever(v);
            }}
          />
          <button type="button" className="tloc-start" onClick={() => void start()}>
            Test starten
          </button>
        </>
      }
      result={result}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={clickCode} label="Der Test" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tloc-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Die fünf Prüfungen macht dein Browser am Knopf oben. Meldungen aus echten Läufen, gekürzt.
            </p>
          ),
        },
      ]}
    >
      <div className="tloc-stage" ref={stageRef}>
        <div className="tloc-shop" lang="en">
          <div className="tloc-area" inert={obstacle === 'inert' && active}>
            {ordered ? <p className="tloc-done">Order placed</p> : button}
          </div>
          {obstacle === 'banner' && active && <div className="tloc-banner">Cookies</div>}
        </div>
      </div>
      <ul className="tloc-checks" aria-label="Prüfungen vor dem Klick">
        {CHECKS.map(({ id, label }) => {
          const value = checks?.[id] ?? null;
          const state = value === null ? 'open' : value ? 'ok' : 'no';
          return (
            <li key={id} data-state={state}>
              <span className="tloc-mark">
                {state === 'ok' && <Icon name="check" size={13} strokeWidth={3} />}
                {state === 'no' && <Icon name="cross" size={13} strokeWidth={3} />}
              </span>
              {label}
              <span className="sr-only">{state === 'ok' ? ': erfüllt' : state === 'no' ? ': nicht erfüllt' : ': offen'}</span>
            </li>
          );
        })}
      </ul>
      <TestReport tests={[test]} file="checkout.spec.ts" />
    </MiniPlayground>
  );
}
