'use client';

import { memo, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-formulare.css';

// Drei kleine Demos zur Lektion „Formulare: kontrolliert und unkontrolliert“.
// Alle Felder sind echte React-Felder. Abgesendet wird nichts, preventDefault hält den Browser zurück.

/* ---------- 1. Beide Varianten mit Render-Zähler ---------- */

type Kind = 'controlled' | 'uncontrolled';

/** Meldet jeden Render, der auf dem Bildschirm ankommt, genau einmal, auch unter StrictMode. */
function useCommitReport(kind: Kind, onCommit: (kind: Kind) => void) {
  const token = {};
  const seen = useRef<object | null>(null);
  useEffect(() => {
    if (seen.current === token) return;
    seen.current = token;
    onCommit(kind);
  });
}

interface FieldProps {
  onCommit: (kind: Kind) => void;
}

// memo: Die Anzeige der Zähler im Elternteil soll die Felder nicht neu rendern.
const ControlledField = memo(function ControlledField({ onCommit }: FieldProps) {
  const [city, setCity] = useState('Berlin');
  useCommitReport('controlled', onCommit);
  return (
    <div className="rfo-card">
      <p className="rfo-name">Kontrolliert</p>
      <label className="rfo-field">
        <span>Stadt</span>
        <input name="controlled" value={city} maxLength={12} autoComplete="off" onChange={(e) => setCity(e.target.value)} />
      </label>
      <p className="rfo-note">State: „{city}“</p>
    </div>
  );
});

const UncontrolledField = memo(function UncontrolledField({ onCommit }: FieldProps) {
  useCommitReport('uncontrolled', onCommit);
  return (
    <div className="rfo-card">
      <p className="rfo-name">Unkontrolliert</p>
      <label className="rfo-field">
        <span>Stadt</span>
        <input name="uncontrolled" defaultValue="Berlin" maxLength={12} autoComplete="off" />
      </label>
      <p className="rfo-note">State: keiner</p>
    </div>
  );
});

const COMPARE_CODE = `function Controlled() {
  const [city, setCity] = useState('Berlin');
  return (
    <input
      name="controlled"
      value={city}
      onChange={(e) => setCity(e.target.value)}
    />
  );
}

function Uncontrolled() {
  return (
    <input name="uncontrolled" defaultValue="Berlin" />
  );
}`;

export function RenderVergleichDemo() {
  const [run, setRun] = useState(0);
  const [renders, setRenders] = useState<Record<Kind, number>>({ controlled: 0, uncontrolled: 0 });
  const [sent, setSent] = useState<Record<Kind, string> | null>(null);
  // Nur setState steckt darin, die Funktion bleibt deshalb für immer dieselbe.
  const [count] = useState(() => (kind: Kind) => setRenders((r) => ({ ...r, [kind]: r[kind] + 1 })));

  return (
    <MiniPlayground
      title="Wer merkt sich den Text?"
      task="Ändere beide Städte und sende dann ab."
      onReset={() => {
        setRenders({ controlled: 0, uncontrolled: 0 });
        setSent(null);
        setRun(run + 1);
      }}
      result={
        sent ? (
          <>
            <code>FormData</code> liest „{sent.controlled}“ und „{sent.uncontrolled}“. Beim Absenden kommst du an beide Texte.
          </>
        ) : (
          <>Links rendert React bei jeder Änderung. Rechts steht der Text nur im DOM, React rendert beim Tippen nicht.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={COMPARE_CODE} /> }]}
    >
      <form
        className="rfo-form"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setSent({ controlled: String(data.get('controlled')), uncontrolled: String(data.get('uncontrolled')) });
        }}
      >
        <div key={run} className="rfo-pair">
          <ControlledField onCommit={count} />
          <UncontrolledField onCommit={count} />
        </div>
        <Facts
          items={[
            { label: 'Renders kontrolliert', value: renders.controlled },
            { label: 'Renders unkontrolliert', value: renders.uncontrolled },
          ]}
        />
        <button type="submit" className="rfo-btn">
          Absenden
        </button>
      </form>
    </MiniPlayground>
  );
}

/* ---------- 2. Das Feld klemmt ---------- */

type Mode = 'ignore' | 'store' | 'upper';
const MODE_OPTIONS = [
  { value: 'ignore' as const, label: 'nichts' },
  { value: 'store' as const, label: 'speichern' },
  { value: 'upper' as const, label: 'groß speichern' },
];

const MODE_BODY: Record<Mode, string> = {
  ignore: '// kein setCode: Das Feld klemmt',
  store: 'setCode(e.target.value);',
  upper: 'setCode(e.target.value.toUpperCase());',
};

const MODE_RESULT: Record<Mode, ReactNode> = {
  ignore: 'Der State bleibt gleich. React setzt das Feld nach jedem Zeichen auf den State zurück.',
  store: 'Der State übernimmt den neuen Text. State und Feld passen zusammen.',
  upper: 'Das Feld zeigt den umgeformten State. Tippst du in der Mitte, springt der Cursor ans Ende.',
};

export function FeldKlemmtDemo() {
  const [mode, setMode] = useState<Mode>('ignore');
  const [code, setCode] = useState('Sale');
  const [typed, setTyped] = useState<string | null>(null);

  const restart = (next: Mode) => {
    setMode(next);
    setCode('Sale');
    setTyped(null);
  };

  return (
    <MiniPlayground
      title="Das Feld klemmt"
      task="Tippe in das Feld. Wechsle dann, was onChange tut."
      onReset={() => restart('ignore')}
      controls={<Segmented label="onChange soll" value={mode} options={MODE_OPTIONS} onChange={restart} />}
      result={MODE_RESULT[mode]}
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="text"
              code={`const [code, setCode] = useState('Sale');

<input
  value={code}
  onChange={(e) => {
    ${MODE_BODY[mode]}
  }}
/>`}
            />
          ),
        },
      ]}
    >
      <label className="rfo-field">
        <span>Gutscheincode</span>
        <input
          value={code}
          maxLength={12}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(e) => {
            const next = e.target.value;
            setTyped(next); // nur für die Anzeige der Demo
            if (mode === 'store') setCode(next);
            if (mode === 'upper') setCode(next.toUpperCase());
          }}
        />
      </label>
      <Facts
        items={[
          { label: 'onChange bekam', value: typed === null ? 'noch nichts' : `„${typed}“` },
          { label: 'State', value: `„${code}“` },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Was in FormData steht ---------- */

const FIELD_NAMES = ['name', 'quantity', 'shipping', 'gift'] as const;
type Entries = Record<string, string>;

const FORM_CODE = `<form onSubmit={(e) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  show(Object.fromEntries(data));
}}>
  <input name="name" defaultValue="Ada" />
  <input name="quantity" type="number"
    defaultValue={2} />
  <select name="shipping" defaultValue="express">
    <option value="standard">Standard</option>
    <option value="express">Express</option>
  </select>
  <input name="gift" type="checkbox" />
  <button type="submit">Bestellen</button>
</form>`;

function OrderFields({ formRef, onRead }: { formRef: RefObject<HTMLFormElement | null>; onRead: (entries: Entries) => void }) {
  return (
    <form
      ref={formRef}
      className="rfo-form"
      onSubmit={(e) => {
        e.preventDefault();
        const entries: Entries = {};
        for (const [key, value] of new FormData(e.currentTarget)) entries[key] = String(value);
        onRead(entries);
      }}
    >
      <div className="rfo-pair">
        <label className="rfo-field">
          <span>Name</span>
          <input name="name" defaultValue="Ada" maxLength={12} autoComplete="off" />
        </label>
        <label className="rfo-field">
          <span>Menge</span>
          <input name="quantity" type="number" min={1} max={99} defaultValue={2} />
        </label>
        <label className="rfo-field">
          <span>Versand</span>
          <select name="shipping" defaultValue="express">
            <option value="standard">Standard</option>
            <option value="express">Express</option>
          </select>
        </label>
        <label className="rfo-check">
          <input name="gift" type="checkbox" />
          <span>Geschenk</span>
        </label>
      </div>
      <div className="rfo-row">
        <button type="submit" className="rfo-btn">
          Bestellen
        </button>
        <button type="button" className="rfo-btn rfo-btn--quiet" onClick={() => formRef.current?.reset()}>
          form.reset()
        </button>
      </div>
    </form>
  );
}

export function FormDataDemo() {
  const form = useRef<HTMLFormElement>(null);
  const [entries, setEntries] = useState<Entries | null>(null);

  return (
    <MiniPlayground
      title="Was in FormData steht"
      task="Bestelle einmal ohne und einmal mit Geschenk. Es wird nichts gesendet."
      onReset={() => {
        form.current?.reset();
        setEntries(null);
      }}
      result={
        entries === null ? (
          <>Die Felder haben nur Startwerte. React speichert keinen der Werte im State.</>
        ) : 'gift' in entries ? (
          <>
            Mit Haken steht bei <code>gift</code> der Text <code>&quot;on&quot;</code>. Die Menge ist Text, keine Zahl.
          </>
        ) : (
          <>
            Ohne Haken fehlt <code>gift</code> ganz. Die Menge ist Text, keine Zahl.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={FORM_CODE} /> }]}
    >
      <OrderFields formRef={form} onRead={setEntries} />
      <dl className="rfo-data">
        {FIELD_NAMES.map((key) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{entries === null ? '–' : key in entries ? JSON.stringify(entries[key]) : 'fehlt'}</dd>
          </div>
        ))}
      </dl>
    </MiniPlayground>
  );
}
