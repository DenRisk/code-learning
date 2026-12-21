'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-event-handling.css';

/*
 * Demo für javascript/event-handling: Listener-Optionen und Event-Methoden.
 * Ein vorgegebenes Kontrollkästchen in einer Karte, drei echte Listener (addEventListener):
 * A und B am Kästchen, C an der Karte. A ruft je nach Auswahl preventDefault(), stopPropagation()
 * oder stopImmediatePropagation() auf und kann mit { once: true } angemeldet werden.
 * Das Protokoll zeigt, was die echten Events melden (target, currentTarget, defaultPrevented)
 * und ob das Häkchen nach dem Klick gesetzt ist. Besucher geben keinen Code ein, nichts wird
 * ausgeführt außer diesem festen Code. Das Kästchen gehört zu keinem Formular: kein Absenden,
 * keine Navigation. Alle Listener hängen an einem AbortController und werden beim Wechsel entfernt.
 */

type Call = 'none' | 'preventDefault' | 'stopPropagation' | 'stopImmediatePropagation';

const CALLS = [
  { value: 'none' as const, label: 'nichts' },
  { value: 'preventDefault' as const, label: 'e.preventDefault()' },
  { value: 'stopPropagation' as const, label: 'e.stopPropagation()' },
  { value: 'stopImmediatePropagation' as const, label: 'e.stopImmediatePropagation()' },
];

type Entry = { name: 'A' | 'B' | 'C'; target: string; currentTarget: string; defaultPrevented: boolean };
type Run = { key: string; entries: Entry[]; checked: boolean };

const describe = (t: EventTarget | null) => (t instanceof Element ? t.tagName.toLowerCase() : String(t));

function codeFor(call: Call, once: boolean): string {
  const lines = ["box.addEventListener('click', (e) => { // A"];
  if (call !== 'none') lines.push(`  e.${call}();`);
  lines.push(once ? '}, { once: true });' : '});');
  lines.push("box.addEventListener('click', logB);  // B");
  lines.push("card.addEventListener('click', logC); // C");
  return lines.join('\n');
}

function summary(run: Run, call: Call, aRemoved: boolean): string {
  const ran = run.entries.map((e) => e.name);
  const list = ran.length > 1 ? `${ran.slice(0, -1).join(', ')} und ${ran[ran.length - 1]}` : ran[0];
  const parts = [`${ran.length > 1 ? 'Es liefen' : 'Es lief nur'} ${list ?? 'kein Listener'}.`];
  if (ran[0] === 'C' && ran.length === 1 && !aRemoved) parts.push('Klick neben das Kästchen: nur die Karte hat ihn bekommen.');
  else if (aRemoved && !ran.includes('A')) parts.push('A fehlt: once hat ihn nach dem ersten Aufruf entfernt.');
  else if (ran.includes('A') && call === 'preventDefault') parts.push('Die Standardaktion fällt weg: Das Häkchen springt zurück.');
  else if (ran.includes('A') && call === 'stopPropagation') parts.push('B liegt am selben Element und läuft. Zur Karte geht es nicht weiter.');
  else if (ran.includes('A') && call === 'stopImmediatePropagation') parts.push('Stoppt B am selben Element und den Weg zur Karte.');
  parts.push(`Häkchen ${run.checked ? 'gesetzt' : 'nicht gesetzt'}.`);
  return parts.join(' ');
}

export function EventLogPlayground() {
  const [call, setCall] = useState<Call>('preventDefault');
  const [once, setOnce] = useState(false);
  const [gen, setGen] = useState(0);
  const key = `${call}/${once}/${gen}`;
  const [run, setRun] = useState<Run | null>(null);
  const [removedKey, setRemovedKey] = useState<string | null>(null);
  const boxRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const labelId = useId();

  useEffect(() => {
    const box = boxRef.current;
    const card = cardRef.current;
    if (!box || !card) return;
    const controller = new AbortController();
    const { signal } = controller;
    let pending: Entry[] = [];

    const record = (name: Entry['name'], e: Event) => {
      if (pending.length === 0) {
        // Erst nach dem Event auswerten: Dann hat der Browser das Häkchen gesetzt oder zurückgenommen.
        setTimeout(() => {
          if (signal.aborted) return;
          const entries = pending;
          pending = [];
          setRun({ key, entries, checked: box.checked });
        }, 0);
      }
      pending.push({ name, target: describe(e.target), currentTarget: describe(e.currentTarget), defaultPrevented: e.defaultPrevented });
    };

    box.addEventListener(
      'click',
      (e) => {
        if (call === 'preventDefault') e.preventDefault();
        else if (call === 'stopPropagation') e.stopPropagation();
        else if (call === 'stopImmediatePropagation') e.stopImmediatePropagation();
        record('A', e);
        if (once) setRemovedKey(key);
      },
      { once, signal },
    );
    box.addEventListener('click', (e) => record('B', e), { signal });
    card.addEventListener('click', (e) => record('C', e), { signal });
    return () => controller.abort();
  }, [call, once, key]);

  const current = run && run.key === key ? run : null;
  const aRemoved = removedKey === key;

  return (
    <div className="jseh-mini">
      <Playground
        title="Listener und Event-Methoden"
        onReset={() => {
          setCall('preventDefault');
          setOnce(false);
          setGen((g) => g + 1);
          if (boxRef.current) boxRef.current.checked = false;
        }}
        controls={
          <div className="jseh-controls">
            <Select label="Listener A ruft auf" value={call} options={CALLS} onChange={setCall} />
            <Toggle label="A mit { once: true }" checked={once} onChange={setOnce} />
          </div>
        }
        previewLabel="Code, Element und Protokoll"
        preview={
          <div className="jseh-stage">
            <pre className="jseh-code" aria-label="Code der Listener" tabIndex={0}>
              <code>{codeFor(call, once)}</code>
            </pre>
            <div ref={cardRef} className="jseh-card">
              <span className="jseh-card-tag" aria-hidden="true">
                div (card)
              </span>
              <input ref={boxRef} type="checkbox" className="jseh-box" aria-labelledby={labelId} defaultChecked={false} />
              <span id={labelId}>Geschenkverpackung (+3,00 €)</span>
            </div>
            <table className="jseh-log">
              <caption>Letzter Klick, type: &apos;click&apos;</caption>
              <thead>
                <tr>
                  <th scope="col">Listener</th>
                  <th scope="col">target</th>
                  <th scope="col">currentTarget</th>
                  <th scope="col">default&shy;Prevented</th>
                </tr>
              </thead>
              <tbody>
                {current && current.entries.length > 0 ? (
                  current.entries.map((e, i) => (
                    <tr key={i}>
                      <th scope="row">{e.name}</th>
                      <td>{e.target}</td>
                      <td>{e.currentTarget}</td>
                      <td>{String(e.defaultPrevented)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4}>noch kein Klick</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="jseh-result">
            {current ? summary(current, call, aRemoved) : 'Klick auf das Kästchen oder drück darauf die Leertaste.'}
          </p>
        }
      />
    </div>
  );
}
