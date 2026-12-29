'use client';

import { memo, useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-events.css';

// Drei kleine Demos zur Lektion „Events in React“. Alle Handler sind echte React-Handler.

/* ---------- 1. Übergeben oder aufrufen? ---------- */

type Mode = 'pass' | 'call';
const MODE_OPTIONS = [
  { value: 'pass' as const, label: '{handleClick}' },
  { value: 'call' as const, label: '{handleClick()}' },
];

/** Zählt mit, ohne beim Rendern State zu setzen. Das Set zählt jeden Render einmal, auch unter StrictMode. */
interface Runs {
  renders: Set<number>;
  clicks: number;
}

const BuyButton = memo(function BuyButton({
  mode,
  round,
  runs,
  onCommit,
}: {
  mode: Mode;
  round: number;
  runs: RefObject<Runs>;
  onCommit: () => void;
}) {
  function handleClick(): undefined {
    if (mode === 'call') runs.current.renders.add(round);
    else runs.current.clicks += 1;
  }
  useEffect(onCommit, [mode, round, onCommit]);
  return (
    <button type="button" className="rev-btn" onClick={mode === 'call' ? handleClick() : handleClick}>
      In den Warenkorb
    </button>
  );
});

export function HandlerPassDemo() {
  const [mode, setMode] = useState<Mode>('pass');
  const [round, setRound] = useState(1);
  const [firstRound, setFirstRound] = useState(1);
  const [clicks, setClicks] = useState(0);
  const [calls, setCalls] = useState(0);
  const runs = useRef<Runs>({ renders: new Set(), clicks: 0 });

  const readCalls = useCallback(() => setCalls(runs.current.renders.size + runs.current.clicks), []);

  const restart = (next: Mode) => {
    runs.current = { renders: new Set(), clicks: 0 };
    setMode(next);
    setClicks(0);
    setRound(round + 1);
    setFirstRound(round + 1);
  };

  const result: Record<Mode, ReactNode> = {
    pass: (
      <>
        React bekommt die Funktion. <code>handleClick</code> läuft bei jedem Klick und nie beim Rendern.
      </>
    ),
    call: (
      <>
        <code>handleClick</code> läuft bei jedem Rendern. React bekommt nur das Ergebnis <code>undefined</code>, ein Klick bewirkt nichts.
      </>
    ),
  };

  return (
    <MiniPlayground
      title="Übergeben oder aufrufen?"
      task="Klick auf den Warenkorb-Button und rendere neu. Wann läuft handleClick?"
      onReset={() => restart('pass')}
      controls={<Segmented label="onClick bekommt" value={mode} options={MODE_OPTIONS} onChange={restart} />}
      result={result[mode]}
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="text"
              code={`function BuyButton() {
  function handleClick() {
    // zählt den Aufruf
  }
  return (
    <button onClick={${mode === 'call' ? 'handleClick()' : 'handleClick'}}>
      In den Warenkorb
    </button>
  );
}`}
            />
          ),
        },
      ]}
    >
      <div className="rev-row">
        {/* Zählt die Klicks unabhängig davon, ob am Button ein Handler hängt */}
        <span
          onClick={() => {
            setClicks((n) => n + 1);
            readCalls();
          }}
        >
          <BuyButton mode={mode} round={round} runs={runs} onCommit={readCalls} />
        </span>
        <button type="button" className="rev-btn rev-btn--quiet" onClick={() => setRound(round + 1)}>
          Neu rendern
        </button>
      </div>
      <Facts
        items={[
          { label: 'Button gerendert', value: `${round - firstRound + 1}-mal` },
          { label: 'Button geklickt', value: `${clicks}-mal` },
          { label: 'handleClick gelaufen', value: `${calls}-mal`, tone: mode === 'call' ? 'bad' : 'good' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Klickweg durch drei Ebenen ---------- */

type Stop = 'none' | 'button' | 'capture';
const STOP_OPTIONS = [
  { value: 'none' as const, label: 'nirgends' },
  { value: 'button' as const, label: 'Button' },
  { value: 'capture' as const, label: 'Karte (Capture)' },
];

const STOP_RESULT: Record<Stop, ReactNode> = {
  none: 'Erst geht es von außen nach innen, dann wieder nach außen.',
  button: 'Der Button hält an. onClick von Karte und Shop läuft nicht mehr.',
  capture: 'Die Karte hält schon auf dem Hinweg an. Kein onClick läuft.',
};

interface Step {
  level: 'Shop' | 'Karte' | 'Button';
  prop: 'onClickCapture' | 'onClick';
  stopped?: boolean;
}

/** Eine Richtung des Klickwegs. Die Nummern laufen über beide Spalten weiter. */
function Way({ title, prop, steps }: { title: string; prop: Step['prop']; steps: Step[] }) {
  const own = steps.map((s, i) => ({ ...s, nr: i + 1 })).filter((s) => s.prop === prop);
  return (
    <div>
      <p>
        <strong>{title}</strong>
        <br />
        <code>{prop}</code>
      </p>
      {own.length === 0 ? (
        <p>kein Handler</p>
      ) : (
        <ol start={own[0].nr}>
          {own.map((s) => (
            <li key={s.nr}>
              {s.level}
              {s.stopped && <em> (stopp)</em>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function PropagationDemo() {
  const [stop, setStop] = useState<Stop>('none');
  const [steps, setSteps] = useState<Step[]>([]);
  const add = (step: Step) => setSteps((old) => [...old, step]);

  return (
    <MiniPlayground
      title="Klickweg durch drei Ebenen"
      task="Klick auf den Button und lies den Weg."
      onReset={() => {
        setStop('none');
        setSteps([]);
      }}
      controls={
        <Segmented
          label="stopPropagation() steht in"
          value={stop}
          options={STOP_OPTIONS}
          onChange={(v) => {
            setStop(v);
            setSteps([]);
          }}
        />
      }
      result={STOP_RESULT[stop]}
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="text"
              code={`<section
  onClickCapture={() => log('Shop')}
  onClick={() => log('Shop')}
>
  <article
    onClickCapture={(e) => {
      log('Karte');${stop === 'capture' ? '\n      e.stopPropagation();' : ''}
    }}
    onClick={() => log('Karte')}
  >
    <button
      onClickCapture={() => log('Button')}
      onClick={(e) => {
        log('Button');${stop === 'button' ? '\n        e.stopPropagation();' : ''}
      }}
    >
      In den Warenkorb
    </button>
  </article>
</section>`}
            />
          ),
        },
      ]}
    >
      <div
        className="rev-level rev-level--shop"
        // Der äußerste Capture-Handler läuft zuerst und beginnt ein neues Protokoll
        onClickCapture={() => setSteps([{ level: 'Shop', prop: 'onClickCapture' }])}
        onClick={() => add({ level: 'Shop', prop: 'onClick' })}
      >
        <span className="rev-name">Shop</span>
        <div
          className="rev-level rev-level--card"
          onClickCapture={(e) => {
            add({ level: 'Karte', prop: 'onClickCapture', stopped: stop === 'capture' });
            if (stop === 'capture') e.stopPropagation();
          }}
          onClick={() => add({ level: 'Karte', prop: 'onClick' })}
        >
          <span className="rev-name">Karte</span>
          <button
            type="button"
            className="rev-btn"
            onClickCapture={() => add({ level: 'Button', prop: 'onClickCapture' })}
            onClick={(e) => {
              add({ level: 'Button', prop: 'onClick', stopped: stop === 'button' });
              if (stop === 'button') e.stopPropagation();
            }}
          >
            In den Warenkorb
          </button>
        </div>
      </div>
      <div className="rev-log">
        {steps.length === 0 ? (
          <p>Noch kein Klick.</p>
        ) : (
          <div className="rev-ways">
            <Way title="Hinweg ↓" prop="onClickCapture" steps={steps} />
            <Way title="Rückweg ↑" prop="onClick" steps={steps} />
          </div>
        )}
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. onChange und das native change ---------- */

interface Count {
  n: number;
  last: string;
}
const ZERO: Count = { n: 0, last: '' };
const show = (c: Count) => (c.n === 0 ? 'noch nie' : `${c.n}-mal, zuletzt „${c.last}“`);

export function ChangeDemo() {
  const input = useRef<HTMLInputElement>(null);
  const [react, setReact] = useState<Count>(ZERO);
  const [native, setNative] = useState<Count>(ZERO);

  useEffect(() => {
    const el = input.current;
    if (!el) return;
    const onNativeChange = () => setNative((c) => ({ n: c.n + 1, last: el.value }));
    el.addEventListener('change', onNativeChange);
    return () => el.removeEventListener('change', onNativeChange);
  }, []);

  return (
    <MiniPlayground
      title="onChange beim Tippen"
      task="Tippe ein paar Buchstaben. Verlass danach das Feld."
      onReset={() => {
        if (input.current) input.current.value = '';
        setReact(ZERO);
        setNative(ZERO);
      }}
      result={
        native.n > 0
          ? 'Das native change kam erst beim Verlassen des Feldes.'
          : react.n > 0
            ? 'React meldet jede Änderung sofort. Das native change wartet noch.'
            : 'Am selben Feld hängen beide: ein onChange von React und ein nativer change-Listener.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="text"
              code={`// React
<input onChange={(e) => count(e.target.value)} />

// Nativ, am selben Element
input.addEventListener('change', () => {
  count(input.value);
});`}
            />
          ),
        },
      ]}
    >
      <label className="rev-field">
        <span>Produkt suchen</span>
        <input
          ref={input}
          type="text"
          autoComplete="off"
          maxLength={12}
          onChange={(e) => {
            const last = e.target.value;
            setReact((c) => ({ n: c.n + 1, last }));
          }}
        />
      </label>
      <button type="button" className="rev-btn rev-btn--quiet" onClick={() => input.current?.blur()}>
        Feld verlassen
      </button>
      <Facts
        items={[
          { label: 'React onChange', value: show(react) },
          { label: 'Natives change', value: show(native) },
        ]}
      />
    </MiniPlayground>
  );
}
