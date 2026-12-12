'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-template-bindings.css';

/*
 * Drei kleine Modelle für angular/template-bindings. Hier läuft kein Angular:
 * Die Demos führen die DOM-Operation aus, die Angular 22 für ein Binding macht (geprüft Dezember 2026).
 * 1. Binding-Labor: [value] → Property, [attr.value] → setAttribute, [class.x] → classList,
 *    [style.width.%] → style, (click) → addEventListener, [(ngModel)] → Property + input-Listener.
 * 2. Property oder Attribut? Acht Fälle mit Empfehlung (DOM-Schema des Angular-Compilers).
 * 3. Methode oder computed(): wie oft eine Berechnung im Template läuft (Produktionsmodus).
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngtb-mini">{children}</div>;
}

function Code({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div>
      {label && <span className="ngtb-code-label">{label}</span>}
      <pre className="ngtb-code">
        {children}
      </pre>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Binding-Labor                                                                            */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'value' | 'attr' | 'twoway' | 'class' | 'style' | 'click';

const MODES: { value: Mode; label: string }[] = [
  { value: 'value', label: '[value]="name()"' },
  { value: 'attr', label: '[attr.value]="name()"' },
  { value: 'twoway', label: '[(ngModel)]="name"' },
  { value: 'class', label: '[class.active]="active()"' },
  { value: 'style', label: '[style.width.%]="progress()"' },
  { value: 'click', label: '(click)="add()"' },
];

const NAMES = ['Anna', 'Ben', 'Cleo'];
const STEPS = [25, 50, 75, 100];

interface Readout {
  prop: string;
  attr: string | null;
  className: string;
  styleAttr: string | null;
  widthPx: number;
}

const EMPTY: Readout = { prop: '', attr: null, className: '', styleAttr: null, widthPx: 0 };

const q = (v: string | null) => (v === null ? 'null (fehlt)' : `"${v}"`);

export function BindingLaborPlayground() {
  const [mode, setMode] = useState<Mode>('value');
  const [nameIdx, setNameIdx] = useState(0);
  // Bei [(ngModel)] schreibt das Feld zurück ins Modell
  const [typed, setTyped] = useState<string | null>(null);
  const [active, setActive] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [count, setCount] = useState(0);
  const [read, setRead] = useState<Readout>(EMPTY);
  const [announce, setAnnounce] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const inputId = useId();

  const name = typed ?? NAMES[nameIdx];
  const progress = STEPS[stepIdx];
  const isInput = mode === 'value' || mode === 'attr' || mode === 'twoway';

  const measure = useCallback(() => {
    const i = inputRef.current;
    const c = cardRef.current;
    const b = barRef.current;
    setRead({
      prop: i ? i.value : '',
      attr: i ? i.getAttribute('value') : null,
      className: c ? c.className : '',
      styleAttr: b ? b.getAttribute('style') : null,
      widthPx: b ? Math.round(b.getBoundingClientRect().width) : 0,
    });
  }, []);

  // Die eigentliche DOM-Operation, wie Angular sie für das gewählte Binding ausführt.
  // Läuft beim ersten Rendern (erste Change Detection) und wenn sich der Modellwert ändert.
  useLayoutEffect(() => {
    const i = inputRef.current;
    if (i) {
      if (mode === 'value' || mode === 'twoway') {
        i.value = NAMES[nameIdx];
      } else if (mode === 'attr') {
        i.setAttribute('value', NAMES[nameIdx]);
      }
    }
    if (cardRef.current) cardRef.current.classList.toggle('active', active);
    if (barRef.current) barRef.current.style.width = `${progress}%`;
    measure();
  }, [mode, nameIdx, active, progress, measure]);

  // Event-Listener: (click) und die input-Seite von [(ngModel)]
  useEffect(() => {
    const i = inputRef.current;
    const onInput = () => {
      if (mode === 'twoway' && i) setTyped(i.value);
      measure();
    };
    i?.addEventListener('input', onInput);
    const b = btnRef.current;
    const onClick = () => setCount((n) => n + 1);
    if (mode === 'click') b?.addEventListener('click', onClick);
    return () => {
      i?.removeEventListener('input', onInput);
      b?.removeEventListener('click', onClick);
    };
  }, [mode, measure]);

  const resetModel = () => {
    setNameIdx(0);
    setTyped(null);
    setActive(false);
    setStepIdx(0);
    setCount(0);
    setAnnounce('');
  };

  const changeModel = () => {
    if (isInput) {
      const next = (nameIdx + 1) % NAMES.length;
      setNameIdx(next);
      setTyped(null);
      setAnnounce(`Modell: name ist jetzt ${NAMES[next]}.`);
    } else if (mode === 'class') {
      setActive(!active);
      setAnnounce(`Modell: active ist jetzt ${!active}.`);
    } else if (mode === 'style') {
      const next = (stepIdx + 1) % STEPS.length;
      setStepIdx(next);
      setAnnounce(`Modell: progress ist jetzt ${STEPS[next]}.`);
    }
  };

  const domOp = (() => {
    switch (mode) {
      case 'value':
        return `input.value = '${name}';`;
      case 'attr':
        return `input.setAttribute('value', '${NAMES[nameIdx]}');`;
      case 'twoway':
        return `input.value = name;   // Modell → DOM\n'input'-Event → name = input.value`;
      case 'class':
        return `div.classList.${active ? 'add' : 'remove'}('active');`;
      case 'style':
        return `div.style.width = '${progress}%';`;
      case 'click':
        return `button.addEventListener('click',\n  () => add());`;
    }
  })();

  const diverged = isInput && read.attr !== null && read.attr !== read.prop;

  const computed =
    isInput
      ? [
          { label: 'Modell name', value: `'${name}'` },
          { label: 'Property input.value', value: `"${read.prop}"` },
          { label: 'Attribut value', value: q(read.attr) },
        ]
      : mode === 'class'
        ? [
            { label: 'Modell active()', value: String(active) },
            { label: 'Attribut class', value: `"${read.className}"` },
          ]
        : mode === 'style'
          ? [
              { label: 'Modell progress()', value: String(progress) },
              { label: 'Attribut style', value: q(read.styleAttr) },
              { label: 'Breite gemessen', value: `${read.widthPx} px` },
            ]
          : [{ label: 'Modell count()', value: String(count) }];

  const result = (() => {
    switch (mode) {
      case 'value':
        return 'Nur die Property wird gesetzt. Tippen ändert das Modell nicht.';
      case 'attr':
        return diverged
          ? 'Verschieden: Nach dem Tippen folgt die Anzeige dem Attribut nicht mehr.'
          : 'Ohne Tippen folgt die Anzeige noch dem Attribut.';
      case 'twoway':
        return 'Zwei Richtungen: Tippen schreibt sofort zurück ins Modell.';
      case 'class':
        return 'Nur die Klasse active wird geschaltet. Die feste Klasse bleibt stehen.';
      case 'style':
        return 'Angular hängt die Einheit an (50 → "50%"). Der Browser rechnet daraus die Pixel.';
      case 'click':
        return 'Echter Listener: Klick, Enter oder Leertaste rufen add() auf.';
    }
  })();

  return (
    <Mini>
      <Playground
        title="Binding-Labor"
        task={<p>Tippen, dann „Modell ändern“.</p>}
        onReset={() => {
          setMode('value');
          resetModel();
        }}
        controls={
          <div className="ngtb-row">
            <Select
              label="Binding im Template"
              value={mode}
              options={MODES}
              onChange={(m) => {
                setMode(m);
                resetModel();
              }}
            />
            {mode !== 'click' && (
              <button type="button" className="btn btn-primary ngtb-btn" onClick={changeModel}>
                Modell ändern
              </button>
            )}
          </div>
        }
        preview={
          <div className="ngtb-lab" key={mode}>
            <div className="ngtb-lab-stage">
              {isInput && (
                <>
                  <label htmlFor={inputId}>Name (echtes input)</label>
                  <input ref={inputRef} id={inputId} className="ngtb-input" type="text" autoComplete="off" spellCheck={false} />
                </>
              )}
              {mode === 'class' && (
                <div ref={cardRef} className="ngtb-card">
                  Karte
                </div>
              )}
              {mode === 'style' && (
                <div className="ngtb-track">
                  <div ref={barRef} className="ngtb-bar" />
                </div>
              )}
              {mode === 'click' && (
                <button ref={btnRef} type="button" className="btn btn-ghost ngtb-real-btn">
                  Klick mich ({count})
                </button>
              )}
            </div>
            <Code>{domOp}</Code>
            <p className="ngtb-visually-hidden" role="status">
              {announce}
            </p>
          </div>
        }
        computed={computed}
        result={<p>{result}</p>}
        note="Modell: Der Code ist die DOM-Operation, die hier echt läuft."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Property oder Attribut?                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Choice = 'prop' | 'attr' | 'both';

interface Case {
  name: string;
  el: string;
  answer: Choice;
  why: string;
}

const CASES: Case[] = [
  {
    name: 'value',
    el: '<input>',
    answer: 'prop',
    why: 'Die Property ist der aktuelle Wert. Das Attribut ist nur der Startwert. Nach dem ersten Tippen ändert es die Anzeige nicht mehr.',
  },
  {
    name: 'checked',
    el: '<input type="checkbox">',
    answer: 'prop',
    why: 'Wie bei value: Das Attribut ist nur der Startzustand. [attr.checked]="false" schreibt checked="false", und das zählt als „vorhanden“.',
  },
  {
    name: 'aria-label',
    el: '<button>',
    answer: 'both',
    why: 'Seit v20.2 schreibt Angular auch bei [aria-label] das Attribut, gut für SSR. [attr.aria-label] geht weiter. Dort ist dokumentiert: null entfernt das Attribut.',
  },
  {
    name: 'colspan',
    el: '<td>',
    answer: 'attr',
    why: '[colspan] gibt den Fehler NG8002: Die DOM-Property heißt colSpan. Nimm [attr.colspan] oder [colSpan].',
  },
  {
    name: 'role',
    el: '<div>',
    answer: 'attr',
    why: 'Das DOM-Schema des Angular-Compilers kennt keine Property role. [role] gibt NG8002, [attr.role] passt.',
  },
  {
    name: 'hidden',
    el: '<p>',
    answer: 'prop',
    why: 'hidden ist eine boolesche Property. [attr.hidden]="false" schreibt hidden="false", und das Element ist trotzdem versteckt.',
  },
  {
    name: 'data-id',
    el: '<li>',
    answer: 'attr',
    why: 'data-* hat keine eigene Property (nur das Objekt dataset). Nimm [attr.data-id].',
  },
  {
    name: 'src',
    el: '<img>',
    answer: 'prop',
    why: '[src] setzt die Property, Angular prüft die URL (Sanitization). [attr.src] ginge auch, bringt aber nichts.',
  },
];

const choiceLabel = (c: Choice, n: string) => (c === 'prop' ? `[${n}]` : c === 'attr' ? `[attr.${n}]` : 'beides geht');

export function PropOderAttrPlayground() {
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState<Record<number, Choice>>({});
  const c = CASES[idx];
  const pick = picks[idx];
  const ok = pick ? pick === c.answer : undefined;

  const options = (['prop', 'attr', 'both'] as const).map((v) => ({ value: v, label: choiceLabel(v, c.name) }));

  return (
    <Mini>
      <Playground
        title="Property oder Attribut?"
        task={<p>Wähle für jeden Fall das passende Binding. Danach siehst du die Begründung.</p>}
        onReset={() => {
          setIdx(0);
          setPicks({});
        }}
        controls={
          <div className="ngtb-row">
            <Segmented
              key={idx}
              label={`Binding für ${c.name}`}
              value={(pick ?? '') as Choice}
              options={options}
              onChange={(v) => setPicks((p) => ({ ...p, [idx]: v }))}
            />
            <div className="ngtb-stepper">
              <button type="button" className="btn btn-ghost ngtb-btn" onClick={() => setIdx((n) => n - 1)} disabled={idx === 0}>
                Zurück
              </button>
              <button type="button" className="btn btn-primary ngtb-btn" onClick={() => setIdx((n) => n + 1)} disabled={idx === CASES.length - 1}>
                Weiter
              </button>
            </div>
          </div>
        }
        preview={
          <div className="ngtb-case">
            <p className="ngtb-case-head">
              <span className="ngtb-case-num">
                Fall {idx + 1} von {CASES.length}
              </span>
              {c.name} an {c.el}
            </p>
            <Code label="Template">{`${c.el.replace('>', '')} [?]="…">`}</Code>
            <div role="status">
              {pick ? (
                <p className="ngtb-verdict" data-ok={String(ok)}>
                  <strong>{ok ? 'Passt. ' : `Empfohlen: ${choiceLabel(c.answer, c.name)}. `}</strong>
                  {c.why}
                </p>
              ) : (
                <p className="ngtb-verdict">Noch keine Wahl.</p>
              )}
            </div>
          </div>
        }
        computed={[{ label: 'Empfohlen', value: pick ? choiceLabel(c.answer, c.name) : '?' }]}
        note="Angular 22.3, geprüft Dezember 2026."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Methode oder computed()                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Calc = 'method' | 'computed';

const MAX_DOTS = 24;

function Dots({ n, kind, mode }: { n: number; kind: 'cd' | 'calc'; mode: Calc }) {
  const shown = Math.min(n, MAX_DOTS);
  return (
    <span className="ngtb-dots" aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className="ngtb-dot" data-kind={kind} data-mode={mode} />
      ))}
      {n > MAX_DOTS && <span className="ngtb-more">+{n - MAX_DOTS}</span>}
    </span>
  );
}

export function MethodeOderComputedPlayground() {
  const [mode, setMode] = useState<Calc>('method');
  const [items, setItems] = useState(3);
  const [cdRuns, setCdRuns] = useState(1);
  const [calls, setCalls] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  // Version der Abhängigkeit, die computed() zuletzt gesehen hat
  const [seen, setSeen] = useState(3);

  const restart = (m: Calc) => {
    setMode(m);
    setItems(3);
    setCdRuns(1);
    setCalls(1);
    setMenuOpen(false);
    setSeen(3);
  };

  // Ein Event im Template markiert die Komponente, danach läuft Change Detection.
  // Methode: jeder Lauf ruft sie auf. computed(): rechnet nur, wenn sich items geändert hat.
  const runCd = (nextItems: number) => {
    setCdRuns((n) => n + 1);
    if (mode === 'method' || nextItems !== seen) {
      setCalls((n) => n + 1);
      setSeen(nextItems);
    }
  };

  const tpl = mode === 'method' ? '<p>Summe: {{ calcTotal() }}</p>' : '<p>Summe: {{ total() }}</p>';

  return (
    <Mini>
      <Playground
        title="Methode oder computed()?"
        task={<p>Mehrmals „Menü auf/zu“ klicken, dann auf computed() umschalten.</p>}
        onReset={() => restart('method')}
        controls={
          <>
            <Segmented
              label="Template liest"
              value={mode}
              options={[
                { value: 'method', label: 'calcTotal()' },
                { value: 'computed', label: 'total() (computed)' },
              ]}
              onChange={restart}
            />
            <div className="ngtb-stepper">
              <button
                type="button"
                className="btn btn-ghost ngtb-btn"
                aria-pressed={menuOpen}
                onClick={() => {
                  setMenuOpen((o) => !o);
                  runCd(items);
                }}
              >
                Menü auf/zu
              </button>
              <button
                type="button"
                className="btn btn-primary ngtb-btn"
                onClick={() => {
                  setItems(items + 1);
                  runCd(items + 1);
                }}
              >
                Artikel dazu ({items})
              </button>
            </div>
          </>
        }
        preview={
          <div className="ngtb-tally">
            <Code>{tpl}</Code>
            <div className="ngtb-tally-row">
              <span>Change Detection</span>
              <Dots n={cdRuns} kind="cd" mode={mode} />
            </div>
            <div className="ngtb-tally-row">
              <span>Berechnung läuft</span>
              <Dots n={calls} kind="calc" mode={mode} />
            </div>
          </div>
        }
        computed={[
          { label: 'Change-Detection-Läufe', value: String(cdRuns) },
          { label: 'Aufrufe der Berechnung', value: String(calls) },
        ]}
        result={
          <p aria-live="polite">
            {mode === 'method'
              ? `Die Methode lief bei jeder Change Detection, auch ohne neue Daten.`
              : `computed() rechnet nur bei neuen Artikeln, sonst liefert es den gemerkten Wert.`}
          </p>
        }
        note="Modell, Produktionsmodus. Im Dev-Modus laufen Methoden öfter (NG0100-Prüfung)."
      />
    </Mini>
  );
}
