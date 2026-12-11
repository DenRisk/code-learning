'use client';

import { useState } from 'react';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/screenreader-accessibility-tree.css';

/**
 * Lektion „Screenreader und der Accessibility Tree“: Lesemodus und Fokusmodus.
 * Reine Simulation nach dem Prinzip von NVDA mit Standardeinstellungen (Benutzerhandbuch von NV Access).
 * Es werden keine echten Tasten abgefangen: Die „Tasten“ sind Buttons, damit echte Screenreader nicht gestört werden.
 */

type Kind = 'heading' | 'text' | 'edit' | 'button';
interface Item {
  kind: Kind;
  label: string;
  field?: 'name' | 'mail';
}

const ITEMS: Item[] = [
  { kind: 'heading', label: 'Kontakt' },
  { kind: 'text', label: 'Wir antworten in zwei Tagen.' },
  { kind: 'edit', label: 'Name', field: 'name' },
  { kind: 'edit', label: 'E-Mail', field: 'mail' },
  { kind: 'button', label: 'Senden' },
];

type Mode = 'browse' | 'focus';
type Key = 'down' | 'h' | 'f' | 'tab' | 'enter' | 'esc';

const KEYS: { key: Key; label: string }[] = [
  { key: 'down', label: 'Pfeil ↓' },
  { key: 'h', label: 'H' },
  { key: 'f', label: 'F' },
  { key: 'tab', label: 'Tab' },
  { key: 'enter', label: 'Enter' },
  { key: 'esc', label: 'Esc' },
];

interface State {
  mode: Mode;
  /** Position des Lesecursors bzw. des Fokus, -1 = Anfang */
  pos: number;
  values: { name: string; mail: string };
  log: { id: number; text: string }[];
  /** Zähler für stabile Keys im Log */
  n: number;
}

const START: State = { mode: 'browse', pos: -1, values: { name: '', mail: '' }, log: [], n: 0 };

const isFocusable = (i: number) => ITEMS[i].kind === 'edit' || ITEMS[i].kind === 'button';

function speak(item: Item, values: State['values']): string {
  if (item.kind === 'heading') return `${item.label}, Überschrift Ebene 2`;
  if (item.kind === 'text') return item.label;
  if (item.kind === 'button') return `${item.label}, Schalter`;
  const v = item.field ? values[item.field] : '';
  return `${item.label}, Eingabefeld, ${v ? v : 'leer'}`;
}

function next(from: number, test: (i: number) => boolean): number {
  for (let i = from + 1; i < ITEMS.length; i++) if (test(i)) return i;
  return -1;
}

function press(s: State, key: Key): State {
  const add = (line: string, patch: Partial<State> = {}): State => ({ ...s, ...patch, n: s.n + 1, log: [...s.log, { id: s.n, text: line }].slice(-3) });
  const item = s.pos >= 0 ? ITEMS[s.pos] : undefined;

  // Tab funktioniert in beiden Modi gleich: Fokus zum nächsten Bedienelement
  if (key === 'tab') {
    let i = next(s.pos, isFocusable);
    if (i < 0) i = next(-1, isFocusable);
    const target = ITEMS[i];
    const mode: Mode = target.kind === 'edit' ? 'focus' : 'browse';
    const switched = mode !== s.mode ? (mode === 'focus' ? 'Fokusmodus. ' : 'Lesemodus. ') : '';
    return add(`Tab: ${switched}${speak(target, s.values)}`, { pos: i, mode });
  }

  if (s.mode === 'focus') {
    if (key === 'esc') return add('Esc: Lesemodus', { mode: 'browse' });
    if (key === 'h' || key === 'f') {
      if (item?.field) {
        const values = { ...s.values, [item.field]: (s.values[item.field] + key).slice(0, 12) };
        return add(`${key.toUpperCase()}: tippt „${key}“ ins Feld ${item.label}`, { values });
      }
    }
    if (key === 'down') return add('Pfeil ↓: geht ans Feld, nicht an den Screenreader');
    if (key === 'enter') return add('Enter: geht ans Feld (in einem echten Formular: abschicken)');
    return s;
  }

  // Lesemodus
  if (key === 'down') {
    const i = s.pos + 1;
    if (i >= ITEMS.length) return add('Pfeil ↓: Ende der Seite');
    return add(`Pfeil ↓: ${speak(ITEMS[i], s.values)}`, { pos: i });
  }
  if (key === 'h') {
    const i = next(s.pos, (j) => ITEMS[j].kind === 'heading');
    return i < 0 ? add('H: keine weitere Überschrift') : add(`H: ${speak(ITEMS[i], s.values)}`, { pos: i });
  }
  if (key === 'f') {
    const i = next(s.pos, isFocusable);
    return i < 0 ? add('F: kein weiteres Formularfeld') : add(`F: ${speak(ITEMS[i], s.values)}`, { pos: i });
  }
  if (key === 'enter') {
    if (item?.kind === 'edit') return add(`Enter: Fokusmodus. ${speak(item, s.values)}`, { mode: 'focus' });
    if (item?.kind === 'button') return add('Enter: Senden wird ausgelöst (Simulation, nichts wird verschickt)');
    return add('Enter: hier gibt es nichts zu bedienen');
  }
  if (key === 'esc') return add('Esc: Du bist schon im Lesemodus');
  return s;
}

export default function ModeSimulator() {
  const [s, setS] = useState<State>(START);
  const target = s.mode === 'focus' ? 'das Formularfeld' : 'den Screenreader';

  return (
    <div className="srt-mini">
      <Playground
        title="Lese- und Fokusmodus"
        task={
          <p>
            Drück <strong>H</strong>, <strong>F</strong>, <strong>Enter</strong> und noch einmal <strong>H</strong>.
          </p>
        }
        onReset={() => setS(START)}
        previewLabel="Mini-Seite"
        controls={
          <fieldset className="srt-keys">
            <legend className="pg-field-head">Taste drücken (simuliert)</legend>
            <div className="srt-key-grid">
              {KEYS.map((k) => (
                <button key={k.key} type="button" className="srt-key" onClick={() => setS((prev) => press(prev, k.key))}>
                  {k.label}
                </button>
              ))}
            </div>
          </fieldset>
        }
        preview={
          <div className="srt-sim" data-mode={s.mode}>
            <p className="srt-mode">
              <span className="srt-mode-badge">{s.mode === 'browse' ? 'Lesemodus' : 'Fokusmodus'}</span>
              <span className="srt-mode-text">Tasten gehen an {target}</span>
            </p>
            <ol className="srt-sim-page">
              {ITEMS.map((item, i) => (
                <li key={i} className={`srt-sim-item srt-sim-${item.kind}`} data-current={i === s.pos || undefined}>
                  {item.kind === 'edit' ? (
                    <>
                      <span className="srt-sim-label">{item.label}</span>
                      <span className="srt-sim-field">{item.field ? s.values[item.field] : ''}</span>
                    </>
                  ) : (
                    item.label
                  )}
                  {i === s.pos && <span className="sr-only"> (aktuelle Position)</span>}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <div>
            <p className="srt-log-title">Ausgabe (vereinfacht)</p>
            <div role="log" aria-label="Ausgabe, vereinfacht">
              <ol className="srt-log">
                {s.log.length === 0 && <li className="srt-dim">Noch nichts gedrückt.</li>}
                {s.log.map((l) => (
                  <li key={l.id}>{l.text}</li>
                ))}
              </ol>
            </div>
          </div>
        }
        note="Simulation nach dem Prinzip von NVDA. Echte Ausgaben klingen anders."
      />
    </div>
  );
}
