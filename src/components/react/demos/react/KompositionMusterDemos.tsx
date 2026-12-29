'use client';

import { createContext, useContext, useId, useState, type ComponentType, type KeyboardEvent, type ReactNode } from 'react';
import { Segmented, Toggle as Switch } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-komposition-muster.css';

// Drei kleine Demos zur Lektion „Komposition und Muster“. Alle benutzen echte Komponenten mit diesen Mustern.

/* ---------- 1. Slots: JSX als Prop ---------- */

interface CardProps {
  name: string;
  badge?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}

function Slot({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="rkm-slot" data-empty={children === undefined}>
      <code>{name}</code>
      {children ?? <span className="rkm-soft">leer</span>}
    </div>
  );
}

function ProductCard({ name, badge, children, action }: CardProps) {
  return (
    <article className="rkm-card">
      <div className="rkm-head">
        <p className="rkm-name">{name}</p>
        <Slot name="badge">{badge}</Slot>
      </div>
      <Slot name="children">{children}</Slot>
      <Slot name="action">{action}</Slot>
    </article>
  );
}

function BuyButton({ onBuy }: { onBuy: () => void }) {
  return (
    <button type="button" className="rkm-btn" onClick={onBuy}>
      Kaufen
    </button>
  );
}

type Action = 'buy' | 'note' | 'none';

export function SlotsDemo() {
  const [hasBadge, setHasBadge] = useState(false);
  const [action, setAction] = useState<Action>('buy');
  const [count, setCount] = useState(0);

  const actions: Record<Action, ReactNode> = {
    buy: <BuyButton onBuy={() => setCount((prev) => prev + 1)} />,
    note: <em>Wieder da im Mai</em>,
    none: undefined,
  };
  const call = [
    '<ProductCard name="Keyboard"',
    hasBadge && '  badge={<b>Sale</b>}',
    action === 'buy' && '  action={<BuyButton onBuy={buy} />}',
    action === 'note' && '  action={<em>Wieder da im Mai</em>}',
    '>',
    '  <p>Mit Geschenkpapier</p>',
    '</ProductCard>',
  ].filter(Boolean);

  return (
    <MiniPlayground
      title="Drei Plätze in einer Karte"
      task="Fülle die Plätze. ProductCard selbst bleibt gleich."
      onReset={() => {
        setHasBadge(false);
        setAction('buy');
        setCount(0);
      }}
      controls={
        <>
          <Segmented
            label="Inhalt für action"
            value={action}
            onChange={setAction}
            options={[
              { value: 'buy', label: 'Knopf' },
              { value: 'note', label: 'Text' },
              { value: 'none', label: 'nichts' },
            ]}
          />
          <Switch label="badge füllen" checked={hasBadge} onChange={setHasBadge} />
        </>
      }
      result={
        action === 'buy' ? (
          <>
            Der Aufrufer zählt die Käufe: <strong>{count}</strong>. Die Karte weiß davon nichts.
          </>
        ) : action === 'note' ? (
          <>Ein anderer Inhalt braucht keine neue Prop wie <code>isSoldOut</code>.</>
        ) : (
          <>Fehlt eine Prop, ist sie <code>undefined</code>. Der Platz bleibt leer.</>
        )
      }
    >
      <ProductCard name="Keyboard" badge={hasBadge ? <b className="rkm-badge">Sale</b> : undefined} action={actions[action]}>
        <p>Mit Geschenkpapier</p>
      </ProductCard>
      <pre className="rkm-code" tabIndex={0} role="region" aria-label="Aktueller Aufruf">
        <code>{call.join('\n')}</code>
      </pre>
    </MiniPlayground>
  );
}

/* ---------- 2. Tabs als Compound Component ---------- */

interface TabsState {
  id: string;
  active: string;
  select: (value: string) => void;
}

const TabsContext = createContext<TabsState | null>(null);

function useTabs() {
  const tabs = useContext(TabsContext);
  if (tabs === null) throw new Error('Tab und TabPanel gehören in <Tabs>.');
  return tabs;
}

function Tabs({ defaultValue, children }: { defaultValue: string; children: ReactNode }) {
  const id = useId();
  const [active, setActive] = useState(defaultValue);
  return <TabsContext value={{ id, active, select: setActive }}>{children}</TabsContext>;
}

function TabList({ label, children }: { label: string; children: ReactNode }) {
  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return; // Alt + Pfeil gehört dem Browser
    const tabs = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const index = tabs.findIndex((tab) => tab === e.target);
    const target: Record<string, number> = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: index - 1, Home: 0, End: -1 };
    const next = target[e.key];
    if (index === -1 || next === undefined) return;
    e.preventDefault();
    tabs.at(next)?.focus();
    tabs.at(next)?.click();
  }
  return (
    <div role="tablist" aria-label={label} className="rkm-tablist" onKeyDown={handleKeyDown}>
      {children}
    </div>
  );
}

function Tab({ value, children }: { value: string; children: ReactNode }) {
  const { id, active, select } = useTabs();
  const isActive = value === active;
  return (
    <button
      type="button"
      role="tab"
      className="rkm-tab"
      id={`${id}-tab-${value}`}
      aria-controls={`${id}-panel-${value}`}
      aria-selected={isActive}
      tabIndex={isActive ? 0 : -1}
      onClick={() => select(value)}
    >
      {children}
    </button>
  );
}

function TabPanel({ value, children }: { value: string; children: ReactNode }) {
  const { id, active } = useTabs();
  return (
    <div role="tabpanel" className="rkm-panel" id={`${id}-panel-${value}`} aria-labelledby={`${id}-tab-${value}`} tabIndex={0} hidden={value !== active}>
      {children}
    </div>
  );
}

type BadgePlace = 'name' | 'tab' | 'panel';

const tabsCode = (place: BadgePlace, reviewsFirst: boolean) => {
  const info = ['    <Tab value="info">Info</Tab>'];
  const reviews = place === 'tab' ? ['    <Tab value="reviews">', '      Reviews <Badge />', '    </Tab>'] : ['    <Tab value="reviews">Reviews</Tab>'];
  return [
    '<Tabs defaultValue="info">',
    place === 'name' ? '  <h3>Keyboard <Badge /></h3>' : '  <h3>Keyboard</h3>',
    '  <TabList label="Keyboard">',
    ...(reviewsFirst ? [...reviews, ...info] : [...info, ...reviews]),
    '  </TabList>',
    '  <TabPanel value="info">…</TabPanel>',
    '  <TabPanel value="reviews">',
    ...(place === 'panel' ? ['    <Badge />'] : []),
    '    …',
    '  </TabPanel>',
    '</Tabs>',
  ].join('\n');
};

export function TabsDemo() {
  const [run, setRun] = useState(0);
  const [place, setPlace] = useState<BadgePlace>('tab');
  const [reviewsFirst, setReviewsFirst] = useState(false);
  const badge = <b className="rkm-badge">2 neu</b>;
  const info = (
    <Tab key="info" value="info">
      Info
    </Tab>
  );
  const reviews = (
    <Tab key="reviews" value="reviews">
      Reviews {place === 'tab' && badge}
    </Tab>
  );
  return (
    <MiniPlayground
      title="Tabs aus Einzelteilen"
      task="Wähle „Reviews“. Stelle dann die Teile um. Bleibt die Auswahl erhalten?"
      onReset={() => {
        setRun(run + 1);
        setPlace('tab');
        setReviewsFirst(false);
      }}
      controls={
        <>
          <Segmented
            label="Das Badge „2 neu“ steht"
            value={place}
            onChange={setPlace}
            options={[
              { value: 'name', label: 'beim Namen' },
              { value: 'tab', label: 'im Tab' },
              { value: 'panel', label: 'im Panel' },
            ]}
          />
          <Switch label="Reviews zuerst" checked={reviewsFirst} onChange={setReviewsFirst} />
        </>
      }
      result={<>Nur das JSX des Aufrufers ändert sich. Die Auswahl bleibt, denn sie liegt im State von <code>Tabs</code>.</>}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={tabsCode(place, reviewsFirst)} label="Aktueller Aufruf" /> }]}
    >
      <div className="rkm-tabs">
        <Tabs key={run} defaultValue="info">
          <p className="rkm-name">Keyboard {place === 'name' && badge}</p>
          <TabList label="Keyboard">{reviewsFirst ? [reviews, info] : [info, reviews]}</TabList>
          <TabPanel value="info">Mechanische Tasten, 900 g, Kabel mit USB-C.</TabPanel>
          <TabPanel value="reviews">
            {place === 'panel' && badge} „Leise und stabil.“ Ada, 5 von 5 Sternen
          </TabPanel>
        </Tabs>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Dieselbe Logik als HOC, Render Prop und Hook ---------- */

interface ToggleState {
  isOn: boolean;
  toggle: () => void;
}
interface CounterState {
  count: number;
  add: () => void;
}

function useToggle() {
  const [isOn, setIsOn] = useState(false);
  const toggle = () => setIsOn((prev) => !prev);
  return [isOn, toggle] as const;
}
function useCounter(): CounterState {
  const [count, setCount] = useState(0);
  return { count, add: () => setCount((prev) => prev + 1) };
}

// Kleine Helfer für das JSX, damit alle Fassungen gleich aussehen. Es sind keine Komponenten.
const saveButton = ({ isOn, toggle }: ToggleState) => (
  <button type="button" className="rkm-btn" aria-pressed={isOn} onClick={toggle}>
    {isOn ? '★' : '☆'} Merken
  </button>
);
const countButton = ({ count, add }: CounterState) => (
  <button type="button" className="rkm-btn" onClick={add}>
    Menge {count} +1
  </button>
);

// Higher-Order Components
function withToggle<P extends object>(Wrapped: ComponentType<P & ToggleState>) {
  return function WithToggle(props: P) {
    const [isOn, toggle] = useToggle();
    return <Wrapped {...props} isOn={isOn} toggle={toggle} />;
  };
}
function withCounter<P extends object>(Wrapped: ComponentType<P & CounterState>) {
  return function WithCounter(props: P) {
    return <Wrapped {...props} {...useCounter()} />;
  };
}
const HocOne = withToggle<object>(function Actions(props: ToggleState) {
  return saveButton(props);
});
const HocTwo = withCounter<object>(
  withToggle<CounterState>(function Actions(props: ToggleState & CounterState) {
    return (
      <>
        {saveButton(props)}
        {countButton(props)}
      </>
    );
  }),
);

// Render Props
function Toggle({ children }: { children: (state: ToggleState) => ReactNode }) {
  const [isOn, toggle] = useToggle();
  return children({ isOn, toggle });
}
function Counter({ children }: { children: (state: CounterState) => ReactNode }) {
  return children(useCounter());
}
function RenderOne() {
  return <Toggle>{(state) => saveButton(state)}</Toggle>;
}
function RenderTwo() {
  return (
    <Toggle>
      {(state) => (
        <Counter>
          {(counter) => (
            <>
              {saveButton(state)}
              {countButton(counter)}
            </>
          )}
        </Counter>
      )}
    </Toggle>
  );
}

// Hooks
function HookOne() {
  const [isOn, toggle] = useToggle();
  return saveButton({ isOn, toggle });
}
function HookTwo() {
  const [isOn, toggle] = useToggle();
  const counter = useCounter();
  return (
    <>
      {saveButton({ isOn, toggle })}
      {countButton(counter)}
    </>
  );
}

type Pattern = 'hoc' | 'render' | 'hook';

interface Version {
  Component: ComponentType;
  /** Komponenten von außen nach innen */
  tree: string[];
  code: string;
}

const VERSIONS: Record<Pattern, { one: Version; two: Version }> = {
  hoc: {
    one: {
      Component: HocOne,
      tree: ['WithToggle', 'Actions'],
      code: `function ActionsView({ isOn, toggle }) {
  return <SaveButton on={isOn} onClick={toggle} />;
}
const Actions = withToggle(ActionsView);`,
    },
    two: {
      Component: HocTwo,
      tree: ['WithCounter', 'WithToggle', 'Actions'],
      code: `function ActionsView({ isOn, toggle, count, add }) {
  return (
    <>
      <SaveButton on={isOn} onClick={toggle} />
      <CountButton count={count} onClick={add} />
    </>
  );
}
const Actions = withCounter(withToggle(ActionsView));`,
    },
  },
  render: {
    one: {
      Component: RenderOne,
      tree: ['Actions', 'Toggle'],
      code: `function Actions() {
  return (
    <Toggle>
      {({ isOn, toggle }) => (
        <SaveButton on={isOn} onClick={toggle} />
      )}
    </Toggle>
  );
}`,
    },
    two: {
      Component: RenderTwo,
      tree: ['Actions', 'Toggle', 'Counter'],
      code: `function Actions() {
  return (
    <Toggle>
      {({ isOn, toggle }) => (
        <Counter>
          {({ count, add }) => (
            <>
              <SaveButton on={isOn} onClick={toggle} />
              <CountButton count={count} onClick={add} />
            </>
          )}
        </Counter>
      )}
    </Toggle>
  );
}`,
    },
  },
  hook: {
    one: {
      Component: HookOne,
      tree: ['Actions'],
      code: `function Actions() {
  const [isOn, toggle] = useToggle();
  return <SaveButton on={isOn} onClick={toggle} />;
}`,
    },
    two: {
      Component: HookTwo,
      tree: ['Actions'],
      code: `function Actions() {
  const [isOn, toggle] = useToggle();
  const { count, add } = useCounter();
  return (
    <>
      <SaveButton on={isOn} onClick={toggle} />
      <CountButton count={count} onClick={add} />
    </>
  );
}`,
    },
  },
};

export function DreiMusterDemo() {
  const [run, setRun] = useState(0);
  const [pattern, setPattern] = useState<Pattern>('hoc');
  const [hasCounter, setHasCounter] = useState(false);
  const treeLabel = useId();
  const { Component, tree, code } = VERSIONS[pattern][hasCounter ? 'two' : 'one'];
  const extra = tree.length - 1;
  return (
    <MiniPlayground
      title="Drei Muster, ein Ergebnis"
      task="Wechsle das Muster und nimm die Menge dazu. Achte auf den Komponentenbaum."
      onReset={() => {
        setRun(run + 1);
        setPattern('hoc');
        setHasCounter(false);
      }}
      controls={
        <>
          <Segmented
            label="Die Logik kommt aus"
            value={pattern}
            onChange={setPattern}
            options={[
              { value: 'hoc', label: 'HOC' },
              { value: 'render', label: 'Render Prop' },
              { value: 'hook', label: 'Hook' },
            ]}
          />
          <Switch label="Zweite Logik: Menge zählen" checked={hasCounter} onChange={setHasCounter} />
        </>
      }
      result={
        extra === 0 ? (
          <>Der Hook läuft in <code>Actions</code> selbst. Es kommt keine Komponente dazu.</>
        ) : (
          <>
            Nur für die Logik {extra === 1 ? 'steht eine zusätzliche Komponente' : `stehen ${extra} zusätzliche Komponenten`} im Baum.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={code} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rkm-actions" key={`${run}-${pattern}-${hasCounter}`}>
        <Component />
      </div>
      <p className="rkm-label" id={treeLabel}>
        Komponentenbaum, von außen nach innen
      </p>
      <ol className="rkm-tree" aria-labelledby={treeLabel}>
        {tree.map((name, i) => (
          <li key={name} style={{ marginInlineStart: i * 22 }} data-extra={name !== 'Actions'}>
            <code>{name}</code>
            {name !== 'Actions' && <span>enthält nur Logik</span>}
          </li>
        ))}
      </ol>
    </MiniPlayground>
  );
}
