'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-server-functions.css';

// Drei kleine Demos zur Lektion „Server Functions und Sicherheit“. Die Seite ist ein statischer Export:
// Es gibt keinen Server, nichts wird gesendet. Die Prüfungen in Demo 2 sind eine echte Funktion, sie läuft nur im Browser.

/* ---------- 1. Einen Aufruf verfolgen ---------- */

type Station = 'Browser' | 'Netz' | 'Server';
const STATIONS: Station[] = ['Browser', 'Netz', 'Server'];

interface Step {
  station: Station;
  title: string;
  text: string;
  result: ReactNode;
}

const STEPS: Step[] = [
  {
    station: 'Browser',
    title: 'Der Aufruf',
    text: `await saveAddress({
  city: 'Berlin',
  zip: '10115',
})`,
    result: 'Es sieht aus wie ein normaler Funktionsaufruf. Der Browser hat aber nur einen Verweis, keinen Code.',
  },
  {
    station: 'Netz',
    title: 'Request: POST',
    text: `Funktion: Kennung von saveAddress
Argumente:
[{"city":"Berlin","zip":"10115"}]`,
    result: 'Aus dem Aufruf wird Text. Diesen Text kann jeder verändern oder selbst schicken.',
  },
  {
    station: 'Server',
    title: 'Prüfen',
    text: `Wer fragt?       Nutzer 1 (Cookie)
Eingabe gültig?  ja`,
    result: 'Jetzt erst läuft deine Funktion. Sie weiß nicht, ob der Aufruf aus deiner Oberfläche kam.',
  },
  {
    station: 'Server',
    title: 'Speichern',
    text: `db.saveAddress(1, {
  city: 'Berlin',
  zip: '10115',
})`,
    result: 'Die 1 kommt aus der Anmeldung, nicht aus den Argumenten.',
  },
  {
    station: 'Netz',
    title: 'Antwort',
    text: '{"ok":true}',
    result: 'Alles, was die Funktion zurückgibt, ist im Browser lesbar.',
  },
  {
    station: 'Browser',
    title: 'Das Ergebnis',
    text: `result.ok // true`,
    result: 'Das await ist fertig, und die Oberfläche kann „Gespeichert“ zeigen.',
  },
];

export function AufrufDemo() {
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;
  return (
    <MiniPlayground
      title="Einen Aufruf verfolgen"
      task="Vereinfachtes Modell, nichts wird gesendet. Geh den Weg Schritt für Schritt."
      onReset={() => setIndex(0)}
      result={step.result}
    >
      <ol className="rsf-stations" aria-label="Stationen">
        {STATIONS.map((s) => (
          <li key={s} aria-current={s === step.station ? 'step' : undefined}>
            {s}
          </li>
        ))}
      </ol>
      <div className="rsf-box">
        <p>
          {index + 1} von {STEPS.length}: {step.title}
        </p>
        <pre>{step.text}</pre>
      </div>
      <div className="rsf-row">
        <button type="button" className="rsf-btn rsf-btn--quiet" aria-disabled={index === 0} onClick={() => setIndex(Math.max(0, index - 1))}>
          Zurück
        </button>
        <button type="button" className="rsf-btn" aria-disabled={isLast} onClick={() => setIndex(Math.min(STEPS.length - 1, index + 1))}>
          Weiter
        </button>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Welche Aufrufe kommen durch? ---------- */

interface Checks {
  login: boolean;
  input: boolean;
  owner: boolean;
}
interface Call {
  label: string;
  /** Kommt aus der Anmeldung, nicht aus den Argumenten */
  userId: number | null;
  orderId: number;
  quantity: number;
  allowed: boolean;
}

const OWNER: Record<number, number> = { 101: 1, 102: 2 };
const CALLS: Call[] = [
  { label: 'Eigene Bestellung, Menge 2', userId: 1, orderId: 101, quantity: 2, allowed: true },
  { label: 'Fremde Bestellung, Menge 2', userId: 1, orderId: 102, quantity: 2, allowed: false },
  { label: 'Eigene Bestellung, Menge −5', userId: 1, orderId: 101, quantity: -5, allowed: false },
  { label: 'Ohne Anmeldung, Menge 2', userId: null, orderId: 101, quantity: 2, allowed: false },
];

/** Dieselbe Reihenfolge wie changeQuantity in der Lektion. Gibt den Grund der Ablehnung zurück oder null. */
function changeQuantity(call: Call, checks: Checks): string | null {
  if (checks.login && call.userId === null) return 'nicht angemeldet';
  if (checks.input && !(Number.isInteger(call.quantity) && call.quantity >= 1 && call.quantity <= 10)) return 'Menge ungültig';
  if (checks.owner && OWNER[call.orderId] !== call.userId) return 'nicht deine Bestellung';
  return null;
}

const NO_CHECKS: Checks = { login: false, input: false, owner: false };

export function PruefungenDemo() {
  const [checks, setChecks] = useState<Checks>(NO_CHECKS);
  const set = (key: keyof Checks) => (on: boolean) => setChecks({ ...checks, [key]: on });
  const results = CALLS.map((call) => ({ call, reason: changeQuantity(call, checks) }));
  const leaks = results.filter((r) => r.reason === null && !r.call.allowed).length;

  let result: string;
  if (leaks > 0) result = `${leaks} von 3 unerlaubten Aufrufen ${leaks === 1 ? 'kommt' : 'kommen'} durch.`;
  else if (!checks.login) result = 'Nichts Unerlaubtes kommt durch, hier aber nur, weil die Besitzprüfung den Aufruf ohne Nutzer mit abfängt.';
  else result = 'Nur der erlaubte Aufruf kommt durch. Erst alle drei Prüfungen zusammen schützen.';

  return (
    <MiniPlayground
      title="Welche Aufrufe kommen durch?"
      task="Vereinfachtes Modell, nichts wird gesendet. Schalte die Prüfungen in changeQuantity ein."
      onReset={() => setChecks(NO_CHECKS)}
      controls={
        <>
          <Toggle label="Angemeldet?" checked={checks.login} onChange={set('login')} />
          <Toggle label="Eingabe gültig?" checked={checks.input} onChange={set('input')} />
          <Toggle label="Eigene Bestellung?" checked={checks.owner} onChange={set('owner')} />
        </>
      }
      result={result}
    >
      <ul className="rsf-calls">
        {results.map(({ call, reason }) => (
          <li key={call.label} data-tone={(reason === null) === call.allowed ? 'good' : 'bad'}>
            <strong>{call.label}</strong>
            {reason === null ? (call.allowed ? '✓ gespeichert, erlaubt' : '✗ gespeichert, obwohl unerlaubt') : `✓ abgelehnt: ${reason}`}
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 3. Was gehört in die Antwort? ---------- */

type Answer = 'record' | 'needed';
const ANSWER_OPTIONS = [
  { value: 'record' as const, label: 'return order' },
  { value: 'needed' as const, label: 'nur Nötiges' },
];

const ORDER = { quantity: 2, total: 9998, userId: 1, purchasePrice: 2100, note: 'zahlt oft zu spät' };
const NEEDED: string[] = ['quantity', 'total'];

export function AntwortDemo() {
  const [answer, setAnswer] = useState<Answer>('record');
  const sent = answer === 'record' ? ORDER : { quantity: ORDER.quantity, total: ORDER.total };
  const fields = Object.entries(sent);
  const extra = fields.filter(([name]) => !NEEDED.includes(name)).length;
  return (
    <MiniPlayground
      title="Was gehört in die Antwort?"
      task="Vereinfachtes Modell. Vergleiche, was die Seite zeigt und was im Browser ankommt."
      onReset={() => setAnswer('record')}
      controls={<Segmented label="Die Funktion gibt zurück" value={answer} options={ANSWER_OPTIONS} onChange={setAnswer} />}
      result={
        extra > 0
          ? `${extra} Felder zeigt die Seite nie. In den DevTools kann der Nutzer sie trotzdem lesen.`
          : 'Im Browser kommt nur an, was die Seite anzeigt.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="text"
              code={
                answer === 'record'
                  ? `const order = await db.findOrder(id);
return order;`
                  : `const order = await db.findOrder(id);
return {
  quantity: order.quantity,
  total: order.total,
};`
              }
            />
          ),
        },
      ]}
    >
      <div className="rsf-box" style={{ minHeight: 0 }}>
        <p>Die Seite zeigt</p>
        Menge 2, zusammen 99,98 €
      </div>
      <div className="rsf-box" style={{ minHeight: 168 }}>
        <p>Im Browser kommt an</p>
        <ul className="rsf-fields">
          {fields.map(([name, value]) => (
            <li key={name}>
              <code>
                {name}: {JSON.stringify(value)}
              </code>
              {!NEEDED.includes(name) && <span>zu viel</span>}
            </li>
          ))}
        </ul>
      </div>
    </MiniPlayground>
  );
}
