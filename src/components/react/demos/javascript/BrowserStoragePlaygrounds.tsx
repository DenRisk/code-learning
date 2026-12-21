'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-browser-storage.css';

/*
 * Demos für javascript/browser-storage.
 * SICHERHEIT: Keine Demo fasst den echten localStorage, sessionStorage, Cookies oder IndexedDB an.
 * Diese Seite speichert dort den Lernfortschritt. Stattdessen ein kleiner Nachbau im Speicher
 * (FakeStorage), der wie das Original jeden Wert mit String() in einen String umwandelt.
 * Besucher geben nichts ein, sie wählen nur vorgegebene Werte.
 */

/* ---------- Speicher-Labor ---------- */

/** Nachbau von Storage: nur Strings, fehlender Schlüssel ergibt null */
class FakeStorage {
  #data = new Map<string, string>();
  setItem(key: string, value: unknown) {
    this.#data.set(String(key), String(value));
  }
  getItem(key: string): string | null {
    return this.#data.has(key) ? (this.#data.get(key) as string) : null;
  }
}

type ValueId = 'string' | 'number' | 'object' | 'array' | 'null' | 'undefined';

const VALUES: { value: ValueId; label: string; source: string; make: () => unknown }[] = [
  { value: 'string', label: "'dark' (String)", source: "'dark'", make: () => 'dark' },
  { value: 'number', label: '3 (Number)', source: '3', make: () => 3 },
  { value: 'object', label: '{ id: 7, qty: 2 }', source: '{ id: 7, qty: 2 }', make: () => ({ id: 7, qty: 2 }) },
  { value: 'array', label: '[7, 8] (Array)', source: '[7, 8]', make: () => [7, 8] },
  { value: 'null', label: 'null', source: 'null', make: () => null },
  { value: 'undefined', label: 'undefined', source: 'undefined', make: () => undefined },
];

type Mode = 'plain' | 'json';
const MODES: { value: Mode; label: string }[] = [
  { value: 'plain', label: 'direkt' },
  { value: 'json', label: 'stringify' },
];

/** Wert so anzeigen, wie ihn die Konsole zeigt */
function show(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
  if (v && typeof v === 'object') {
    const parts = Object.entries(v).map(([k, val]) => `${k}: ${show(val)}`);
    return `{ ${parts.join(', ')} }`;
  }
  return String(v);
}

const typeName = (v: unknown) => (v === null ? 'null' : typeof v);

interface LabResult {
  stored: string | null;
  read: string | null;
  parsed: { ok: true; value: unknown } | { ok: false; name: string };
  same: boolean;
}

function runLab(valueId: ValueId, mode: Mode): LabResult {
  const original = VALUES.find((v) => v.value === valueId)!.make();
  const storage = new FakeStorage();
  storage.setItem('pref', mode === 'json' ? JSON.stringify(original) : original);
  const read = storage.getItem('pref');
  let parsed: LabResult['parsed'];
  try {
    parsed = { ok: true, value: JSON.parse(read as string) };
  } catch (err) {
    parsed = { ok: false, name: (err as Error).name };
  }
  const same = parsed.ok && JSON.stringify(parsed.value) === JSON.stringify(original) && typeName(parsed.value) === typeName(original);
  return { stored: read, read, parsed, same };
}

function labVerdict(r: LabResult, mode: Mode, valueId: ValueId): string {
  if (r.stored === '[object Object]') return 'String() macht aus dem Objekt [object Object]. Die Daten sind weg, JSON.parse wirft.';
  if (!r.parsed.ok && valueId === 'undefined')
    return 'undefined ist kein JSON-Wert. setItem speichert den Text undefined, JSON.parse wirft.';
  if (!r.parsed.ok) return 'Im Speicher steht ein String, aber kein gültiges JSON. Deshalb wirft JSON.parse.';
  if (r.same && mode === 'plain') return 'Klappt nur zufällig: String() liefert hier gültiges JSON. Verlass dich nicht darauf.';
  if (r.same) return 'Hin und zurück: stringify beim Speichern, parse beim Lesen. Inhalt und Typ stimmen wieder.';
  return 'JSON.parse liefert etwas anderes als den Originalwert.';
}

export function SpeicherLabor() {
  const [valueId, setValueId] = useState<ValueId>('object');
  const [mode, setMode] = useState<Mode>('plain');
  const v = VALUES.find((x) => x.value === valueId)!;
  const r = runLab(valueId, mode);
  const setCall = mode === 'json' ? `JSON.stringify(${v.source})` : v.source;

  return (
    <div className="jsbst-mini">
      <Playground
        title="Speicher-Labor"
        onReset={() => {
          setValueId('object');
          setMode('plain');
        }}
        controls={
          <div className="jsbst-controls">
            <Select label="Wert" value={valueId} options={VALUES} onChange={setValueId} />
            <Segmented label="setItem mit" value={mode} options={MODES} onChange={setMode} />
          </div>
        }
        previewLabel="Speicher und Rückweg"
        preview={
          <div className="jsbst-stage">
            <pre className="jsbst-code" tabIndex={0} aria-label="Code">
              <code>{`storage.setItem('pref', ${setCall});\nconst text = storage.getItem('pref');\nJSON.parse(text);`}</code>
            </pre>
            <dl className="jsbst-dl">
              <dt>getItem</dt>
              <dd>
                <code>{show(r.read)}</code> <span className="jsbst-type">{typeName(r.read)}</span>
              </dd>
              <dt>JSON.parse</dt>
              <dd>
                {r.parsed.ok ? (
                  <>
                    <code>{show(r.parsed.value)}</code> <span className="jsbst-type">{typeName(r.parsed.value)}</span>
                  </>
                ) : (
                  <code className="jsbst-error">{r.parsed.name}</code>
                )}
              </dd>
            </dl>
          </div>
        }
        result={
          <p role="status" className="jsbst-result">
            {labVerdict(r, mode, valueId)}
          </p>
        }
      />
    </div>
  );
}

/* ---------- Lebensdauer im Vergleich ---------- */

type EventId = 'reload' | 'newtab' | 'closetab' | 'restart' | 'request';

const EVENTS: { value: EventId; label: string }[] = [
  { value: 'reload', label: 'Seite neu laden' },
  { value: 'newtab', label: 'Shop in neuem Tab öffnen' },
  { value: 'closetab', label: 'Tab zu, Shop neu öffnen (Browser offen)' },
  { value: 'restart', label: 'Browser neu starten' },
  { value: 'request', label: 'Seite schickt einen Request' },
];

type Cell = { text: string; state: 'keep' | 'gone' | 'sent' | 'local' };

const ROWS = ['localStorage', 'sessionStorage', 'Session-Cookie', 'Cookie mit max-age'] as const;

const keep: Cell = { text: 'bleibt', state: 'keep' };
const gone: Cell = { text: 'weg', state: 'gone' };
const local: Cell = { text: 'nicht gesendet', state: 'local' };
const sent: Cell = { text: 'gesendet', state: 'sent' };

// Fakten laut MDN (Window.sessionStorage, Using HTTP cookies). Session-Cookie = ohne Expires/Max-Age.
const LIFETIME: Record<EventId, { cells: Cell[]; why: string }> = {
  reload: {
    cells: [keep, keep, keep, keep],
    why: 'Neu laden beendet weder Tab noch Browser-Sitzung. Alle vier Werte bleiben.',
  },
  newtab: {
    cells: [keep, gone, keep, keep],
    why: 'sessionStorage gehört zum Tab. Ein neuer Tab startet mit einem eigenen, leeren sessionStorage.',
  },
  closetab: {
    cells: [keep, gone, keep, keep],
    why: 'Tab zu löscht sein sessionStorage. Ein Session-Cookie lebt, bis die Browser-Sitzung endet.',
  },
  restart: {
    cells: [keep, gone, gone, keep],
    why: 'sessionStorage und Session-Cookie sind weg, außer der Browser stellt die Sitzung wieder her.',
  },
  request: {
    cells: [local, local, sent, sent],
    why: 'Nur Cookies reisen mit, im Header Cookie. Web Storage bleibt im Browser.',
  },
};

export function LebensdauerVergleich() {
  const [eventId, setEventId] = useState<EventId>('newtab');
  const row = LIFETIME[eventId];

  return (
    <div className="jsbst-mini">
      <Playground
        title="Wie lange lebt was?"
        onReset={() => setEventId('newtab')}
        controls={<Select label="Was passiert?" value={eventId} options={EVENTS} onChange={setEventId} />}
        previewLabel="Gespeicherte Werte"
        preview={
          <div className="jsbst-stage">
            <pre className="jsbst-code" tabIndex={0} aria-label="Vorher im Shop ausgeführt">
              <code>{`// vorher im Shop ausgeführt:\nlocalStorage.setItem('theme', 'dark');\nsessionStorage.setItem('step', '2');\ndocument.cookie = 'currency=EUR';\ndocument.cookie = 'lang=de; max-age=2592000';`}</code>
            </pre>
            <table className="jsbst-table">
              <caption className="sr-only">Ergebnis je Speicher</caption>
              <thead>
                <tr>
                  <th scope="col">Speicher</th>
                  <th scope="col">Danach</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((name, i) => (
                  <tr key={name}>
                    <th scope="row">
                      <code>{name}</code>
                    </th>
                    <td>
                      <span className={`jsbst-badge jsbst-${row.cells[i].state}`}>{row.cells[i].text}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="jsbst-result">
            {row.why}
          </p>
        }
      />
    </div>
  );
}
