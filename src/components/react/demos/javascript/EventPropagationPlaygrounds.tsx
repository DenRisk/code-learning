'use client';

import { useEffect, useRef, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-event-propagation.css';

/*
 * Demos für javascript/event-propagation.
 *
 * 1. PropagationPlayground: ein vorgegebener verschachtelter Baum ul > li > button mit echten
 *    Listenern (addEventListener). Bei jeder Einstellung löst die Demo einen echten Klick aus
 *    (HTMLElement.click() auf dem gewählten Element), Besucher können die Kästen auch selbst
 *    anklicken. Das Protokoll zeigt, was die echten Events melden (currentTarget, eventPhase, target).
 * 2. DelegationPlayground: eine Warenkorb-Liste mit vorgegebenen Produkten. Entweder ein
 *    delegierter Listener am ul oder je Button ein eigener Listener, angemeldet beim Umschalten.
 *    Neue Produkte (feste Liste) zeigen, wer reagiert.
 *
 * Besucher geben nichts ein, es wird kein fremder Code ausgeführt, kein innerHTML. Alle Listener
 * hängen an Elementen dieser Insel und an einem AbortController, der sie beim Wechsel entfernt.
 */

const describe = (t: EventTarget | null) => (t instanceof Element ? t.tagName.toLowerCase() : String(t));

/* ------------------------------------------------------------------------------------------ */
/* 1. Phasen und stopPropagation                                                                */
/* ------------------------------------------------------------------------------------------ */

type ElName = 'ul' | 'li' | 'button';
type Stop = 'none' | 'ul-c' | 'li-c' | 'button-b' | 'li-b';

const TARGETS = [
  { value: 'button' as const, label: 'button' },
  { value: 'li' as const, label: 'li' },
  { value: 'ul' as const, label: 'ul' },
];

const STOPS = [
  { value: 'none' as const, label: 'nirgends' },
  { value: 'ul-c' as const, label: 'ul, Capturing' },
  { value: 'li-c' as const, label: 'li, Capturing' },
  { value: 'button-b' as const, label: 'button' },
  { value: 'li-b' as const, label: 'li, Bubbling' },
];

const PHASES: Record<number, string> = { 1: '1 Capturing', 2: '2 Ziel', 3: '3 Bubbling' };

type Row = { current: string; phase: number; target: string; stopped: boolean };
type Run = { key: string; rows: Row[] };

function codeFor(capture: boolean): string {
  const lines: string[] = [];
  if (capture) lines.push("[ul, li].forEach((el) => el.addEventListener('click', log, true));");
  lines.push("[button, li, ul].forEach((el) => el.addEventListener('click', log));");
  return lines.join('\n');
}

/** Höchstens 90 Zeichen, eine Statuszeile */
function summary(run: Run, capture: boolean, stop: Stop): string {
  const stopped = run.rows.find((r) => r.stopped);
  if (stopped) return `stopPropagation() in ${stopped.current}: Kein weiteres Element bekommt den Klick.`;
  if (stop !== 'none') return 'Der Listener mit stopPropagation() lief bei diesem Klick nicht.';
  return capture
    ? 'Erst Capturing nach innen, dann das Ziel, dann Bubbling nach außen.'
    : 'Ohne Capture-Listener: nur Ziel und Bubbling, von innen nach außen.';
}

export function PropagationPlayground() {
  const [target, setTarget] = useState<ElName>('button');
  const [stop, setStop] = useState<Stop>('none');
  const [capture, setCapture] = useState(true);
  const [gen, setGen] = useState(0);
  const key = `${target}/${stop}/${capture}/${gen}`;
  const [run, setRun] = useState<Run | null>(null);
  const ulRef = useRef<HTMLUListElement>(null);
  const liRef = useRef<HTMLLIElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const els: Record<ElName, HTMLElement | null> = { ul: ulRef.current, li: liRef.current, button: buttonRef.current };
    if (!els.ul || !els.li || !els.button) return;
    const controller = new AbortController();
    const { signal } = controller;
    let pending: Row[] = [];

    const listen = (name: ElName, phase: 'c' | 'b') => (e: Event) => {
      const stopHere = stop === `${name}-${phase}`;
      if (stopHere) e.stopPropagation();
      if (pending.length === 0) {
        // Nach dem Event auswerten: Dann sind alle Listener dieses Klicks gelaufen.
        setTimeout(() => {
          if (signal.aborted) return;
          const rows = pending;
          pending = [];
          setRun({ key, rows });
        }, 0);
      }
      pending.push({ current: describe(e.currentTarget), phase: e.eventPhase, target: describe(e.target), stopped: stopHere });
    };

    if (capture) {
      for (const name of ['ul', 'li'] as const) els[name]!.addEventListener('click', listen(name, 'c'), { capture: true, signal });
    }
    for (const name of ['button', 'li', 'ul'] as const) els[name]!.addEventListener('click', listen(name, 'b'), { signal });

    // Ein echter Klick auf das gewählte Element, damit das Protokoll sofort etwas zeigt
    els[target]!.click();
    return () => controller.abort();
  }, [target, stop, capture, key]);

  const current = run && run.key === key ? run : null;

  return (
    <div className="jsep-mini">
      <Playground
        title="Der Weg eines Klicks"
        onReset={() => {
          setTarget('button');
          setStop('none');
          setCapture(true);
          setGen((g) => g + 1);
        }}
        controls={
          <div className="jsep-controls">
            <div className="jsep-pair">
              <Select label="Klick auf" value={target} options={TARGETS} onChange={setTarget} />
              <Select label="stopPropagation() in" value={stop} options={STOPS} onChange={setStop} />
            </div>
            <Toggle label="Capture an ul und li" checked={capture} onChange={setCapture} />
          </div>
        }
        previewLabel="Code, DOM und Protokoll"
        preview={
          <div className="jsep-stage">
            <pre className="jsep-code" aria-label="Code der Listener" tabIndex={0}>
              <code>{codeFor(capture)}</code>
            </pre>
            <ul ref={ulRef} className="jsep-box jsep-ul" aria-label="Beispiel-Liste">
              <li ref={liRef} className="jsep-box jsep-li">
                <span className="jsep-tag" aria-hidden="true">
                  li
                </span>
                <span>Keyboard</span>
                <button ref={buttonRef} type="button" className="jsep-btn">
                  Entfernen
                </button>
              </li>
            </ul>
            <table className="jsep-log" aria-label="Listener in Aufrufreihenfolge">
              <thead>
                <tr>
                  <th scope="col">current&shy;Target</th>
                  <th scope="col">Phase</th>
                  <th scope="col">target</th>
                </tr>
              </thead>
              <tbody>
                {current ? (
                  current.rows.map((r, i) => (
                    <tr key={i} data-phase={r.phase}>
                      <th scope="row">
                        {r.current}
                        {r.stopped ? ' ■' : ''}
                      </th>
                      <td>{PHASES[r.phase] ?? String(r.phase)}</td>
                      <td>{r.target}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3}>…</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="jsep-result">
            {current ? summary(current, capture, stop) : 'Klick läuft …'}
          </p>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Delegation mit dynamisch hinzugefügten Produkten                                          */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'delegation' | 'each';
type Product = { id: number; name: string };

const START: Product[] = [
  { id: 7, name: 'Keyboard' },
  { id: 8, name: 'Mouse' },
];
const MORE: Product[] = [
  { id: 9, name: 'Monitor' },
  { id: 10, name: 'Headset' },
];

const MODES = [
  { value: 'delegation' as const, label: 'Delegation' },
  { value: 'each' as const, label: 'Je Button' },
];

type Status = { text: string; handled: boolean } | null;

function delegationCode(mode: Mode): string {
  return mode === 'delegation'
    ? [
        "list.addEventListener('click', (e) => {",
        "  const btn = e.target.closest('button[data-action]');",
        '  if (!btn || !list.contains(btn)) return;',
        "  remove(btn.closest('li').dataset.id);",
        '});',
      ].join('\n')
    : [
        "// einmal beim Start, für die Buttons, die es gibt",
        "for (const btn of list.querySelectorAll('button')) {",
        "  btn.addEventListener('click', () => remove(btn.dataset.id));",
        '}',
      ].join('\n');
}

export function DelegationPlayground() {
  const [mode, setMode] = useState<Mode>('delegation');
  const [items, setItems] = useState<Product[]>(START);
  const [listening, setListening] = useState<number[]>([]);
  const [status, setStatus] = useState<Status>(null);
  const [gen, setGen] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Listener anmelden: beim Umschalten (und beim Zurücksetzen), nicht beim Hinzufügen
  useEffect(() => {
    const wrap = wrapRef.current;
    const list = listRef.current;
    if (!wrap || !list) return;
    const controller = new AbortController();
    const { signal } = controller;
    const handled = new WeakSet<Event>();
    const nameOf = (btn: Element) => (btn instanceof HTMLElement ? (btn.dataset.name ?? '') : '');
    const remove = (id: number) => {
      setItems((all) => all.filter((p) => p.id !== id));
      // Ein entferntes Element nimmt seinen Listener mit
      setListening((ids) => ids.filter((x) => x !== id));
    };

    if (mode === 'delegation') {
      setListening([]);
      list.addEventListener(
        'click',
        (e) => {
          const btn = e.target instanceof Element ? e.target.closest('button[data-action]') : null;
          if (!btn || !list.contains(btn)) return;
          const id = Number(btn.closest('li')?.dataset.id);
          handled.add(e);
          setStatus({ text: `${nameOf(btn)}: Der eine Listener am ul hat reagiert (target: ${describe(e.target)}).`, handled: true });
          remove(id);
        },
        { signal },
      );
    } else {
      const ids: number[] = [];
      for (const btn of list.querySelectorAll<HTMLButtonElement>('button[data-action]')) {
        const id = Number(btn.dataset.id);
        ids.push(id);
        btn.addEventListener(
          'click',
          () => {
            setStatus({ text: `${nameOf(btn)}: Sein eigener Listener hat reagiert.`, handled: true });
            remove(id);
          },
          { signal },
        );
        btn.addEventListener('click', (e) => handled.add(e), { signal });
      }
      setListening(ids);
    }

    // Beobachter an der Insel (Bubbling, läuft zuletzt): meldet Klicks, auf die niemand reagiert hat
    wrap.addEventListener(
      'click',
      (e) => {
        const btn = e.target instanceof Element ? e.target.closest('button[data-action]') : null;
        if (!btn || handled.has(e)) return;
        setStatus({ text: `${nameOf(btn)}: Kein Listener angemeldet. Nichts passiert.`, handled: false });
      },
      { signal },
    );
    return () => controller.abort();
  }, [mode, gen]);

  const next = MORE.find((p) => !items.some((i) => i.id === p.id));
  const listenerCount = mode === 'delegation' ? 1 : items.filter((p) => listening.includes(p.id)).length;

  return (
    <div className="jsep-mini">
      <Playground
        title="Delegation und neue Elemente"
        onReset={() => {
          setMode('delegation');
          setItems(START);
          setStatus(null);
          setGen((g) => g + 1);
        }}
        controls={
          <div className="jsep-controls">
            <Segmented label="Listener" value={mode} options={MODES} onChange={setMode} />
          </div>
        }
        previewLabel="Code und Warenkorb"
        preview={
          <div className="jsep-stage" ref={wrapRef}>
            <pre className="jsep-code" aria-label="Code der Listener" tabIndex={0}>
              <code>{delegationCode(mode)}</code>
            </pre>
            <ul ref={listRef} className="jsep-cart" aria-label="Warenkorb">
              {items.map((p) => (
                <li key={p.id} data-id={p.id} className="jsep-item">
                  <span>{p.name}</span>
                  <button type="button" className="jsep-btn" data-action="remove" data-id={p.id} data-name={p.name} aria-label={`${p.name} entfernen`}>
                    <span className="jsep-icon" aria-hidden="true">
                      ✕
                    </span>{' '}
                    Entfernen
                  </button>
                </li>
              ))}
              {items.length === 0 ? <li className="jsep-item jsep-empty">Warenkorb leer</li> : null}
            </ul>
            <div className="jsep-add-row">
              <button type="button" className="btn btn-ghost jsep-add" disabled={!next} onClick={() => next && setItems((all) => [...all, next])}>
                {next ? `+ ${next.name} hinzufügen` : 'Alle Produkte da'}
              </button>
              <span className="jsep-count">{`Listener: ${listenerCount}`}</span>
            </div>
          </div>
        }
        result={
          <p role="status" className="jsep-result" data-handled={status ? String(status.handled) : undefined}>
            {status
              ? status.text
              : mode === 'delegation'
                ? 'Füge ein Produkt hinzu und entferne es. Ein Listener am ul reicht für alle.'
                : 'Füge ein Produkt hinzu und klick dort auf Entfernen.'}
          </p>
        }
      />
    </div>
  );
}
