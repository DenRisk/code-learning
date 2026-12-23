'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { cleanHtml, FORM_CSS, useLiveForm, type El } from './useLiveForm';
import '../../../../styles/demos/input-types.css';

// Drei kleine Demos zur Lektion „Input-Typen“.
// Die Lern-Seite setzt Werte per input.value = … in ein echtes Feld im iframe und liest danach aus,
// was der Browser daraus gemacht hat. Eingaben verlassen den Browser nie.

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;
const Val = ({ children }: { children: ReactNode }) => <span className="it-val">{children}</span>;

/** Werte so anzeigen, wie die Konsole sie zeigt */
const q = (s: string) => JSON.stringify(s);

/* ---------- 1. Typ und Testwert ---------- */

type InputType = 'text' | 'email' | 'number' | 'range' | 'date' | 'color';
const TYPES = (['text', 'email', 'number', 'range', 'date', 'color'] as const).map((t) => ({ value: t, label: t }));
const VALUES = ['1,5', '1e3', '150', 'abc', 'user@', ' a@b ', '2026-02-30', '2026-02-28'].map((v) => ({ value: v, label: q(v) }));

interface TypeState {
  /** null: Der Nutzer hat selbst im Feld etwas geändert */
  applied: string | null;
  value: string;
  flag: string | null;
}

function typeResult(type: InputType, { applied, value, flag }: TypeState): ReactNode {
  if (applied === null) return 'Das ist der Wert nach deiner eigenen Eingabe in der Vorschau.';
  const same = value === applied;
  switch (type) {
    case 'text':
      return 'Ein Textfeld nimmt fast alles unverändert an. Nur Zeilenumbrüche fallen weg.';
    case 'email':
      if (flag) return 'Der Text bleibt stehen, ist aber keine gültige Adresse. Aufräumen und Prüfen sind zwei Schritte.';
      return 'Die Leerzeichen am Rand sind weg. Eine Domain ohne Punkt ist für den Browser gültig.';
    case 'number':
      if (!same) return 'Das ist keine gültige Zahl für den Browser. Der Wert ist leer, und einen Fehler gibt es nicht.';
      return applied === '1e3' ? '1e3 ist eine gültige Schreibweise für 1000. Der Text bleibt so stehen.' : 'Das ist eine gültige Zahl. Der Wert bleibt, wie er ist.';
    case 'range':
      return /^(150|1e3)$/.test(applied)
        ? 'Die Zahl ist zu groß. Der Browser nimmt das Maximum, ohne Angabe 100.'
        : 'Das ist keine gültige Zahl. Ein Regler ist nie leer, deshalb steht er in der Mitte.';
    case 'date':
      if (same) return 'Das Format stimmt, und den Tag gibt es. Der Wert bleibt.';
      return applied === '2026-02-30' ? 'Das Muster stimmt, aber den 30. Februar gibt es nicht. Der Wert ist leer.' : 'Das ist kein Datum im Format JJJJ-MM-TT. Der Wert ist leer.';
    case 'color':
      return 'Das ist keine Farbe. Ein Farbfeld ist nie leer, deshalb nimmt der Browser Schwarz.';
  }
}

export function InputValueDemo() {
  const [type, setType] = useState<InputType>('number');
  const [test, setTest] = useState('1,5');
  const [frame, setFrame] = useState(0);
  const [m, setM] = useState<TypeState | null>(null);
  const docRef = useRef<Document | null>(null);
  const lastEl = useRef<El>(null);
  const testRef = useRef(test);
  testRef.current = test;
  const html = `<form>
  <label>Testfeld
    <input type="${type}">
  </label>
</form>`;

  const read = useCallback((el: El, applied: string | null) => {
    setM({ applied, value: el.value, flag: el.validity.valid ? null : el.validity.typeMismatch ? 'typeMismatch' : 'ungültig' });
  }, []);

  /** Testwert per Skript setzen, genau wie input.value = … */
  const apply = useCallback(() => {
    const el: El = docRef.current?.querySelector('input');
    if (!el) return;
    lastEl.current = el;
    el.value = testRef.current;
    read(el, testRef.current);
  }, [read]);

  const onRender = useCallback(
    (doc: Document) => {
      if (docRef.current !== doc) {
        docRef.current = doc;
        doc.addEventListener('input', (e) => read(e.target, null));
        doc.addEventListener('submit', (e) => e.preventDefault());
      }
      // onRender läuft auch bei neuer Breite. Dann bleibt eine eigene Eingabe stehen.
      if (doc.querySelector('input') !== lastEl.current) apply();
    },
    [apply, read],
  );

  useEffect(() => apply(), [test, apply]);

  return (
    <MiniPlayground
      title="Was bleibt vom Wert übrig?"
      task="Wähle Typ und Testwert. Sag vorher, was danach im Feld steht."
      onReset={() => {
        setType('number');
        setTest('1,5');
        docRef.current = null;
        setFrame((n) => n + 1);
      }}
      controls={
        <>
          <Select label="type" value={type} options={TYPES} onChange={setType} />
          <Select label="Per Skript gesetzt" value={test} options={VALUES} onChange={setTest} />
        </>
      }
      result={m ? typeResult(type, m) : 'Gleich siehst du den Wert.'}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={html} />
              <MiniCode lang="text" label="JavaScript" code={`feld.value = ${q(test)};`} />
            </>
          ),
        },
      ]}
    >
      <LivePreview key={frame} title={`Vorschau: Feld mit type ${type}`} html={html} css={FORM_CSS} minHeight={58} onRender={onRender} />
      <Facts
        items={[
          { label: <C>feld.value</C>, value: m ? <Val>{q(m.value)}</Val> : '…' },
          { label: 'Prüfung', value: m ? (m.flag ?? 'gültig') : '…', tone: m ? (m.flag ? 'bad' : 'good') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Tippen oder setzen ---------- */

type Source = 'leer' | 'getippt' | 'skript';
const NUMBER_HTML = `<form>
  <label>Anzahl
    <input type="number" step="any">
  </label>
</form>`;

export function BadInputDemo() {
  const [source, setSource] = useState<Source>('leer');
  const [m, setM] = useState<{ value: string; bad: boolean } | null>(null);

  const { docRef, onRender, measure, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const el = doc.querySelector('input');
      if (el) setM({ value: el.value, bad: el.validity.badInput });
    },
    onInput: () => setSource('getippt'),
  });

  const setByScript = () => {
    const el = docRef.current?.querySelector('input');
    if (!el) return;
    el.value = '1e';
    setSource('skript');
    measure();
  };

  return (
    <MiniPlayground
      title="Tippen oder per Skript setzen?"
      task={
        <>
          Tipp <C>1e</C> in das Feld. Am Handy reicht auch ein Minus. Setz danach denselben Text per Skript.
        </>
      }
      onReset={() => {
        setSource('leer');
        resetForm();
      }}
      controls={
        <button type="button" className="it-btn" onClick={setByScript}>
          Per Skript: <code>feld.value = &quot;1e&quot;</code>
        </button>
      }
      result={
        source === 'skript' ? (
          <>
            Der Browser hat den Text weggeräumt. Das Feld ist wirklich leer, und <C>badInput</C> bleibt <C>false</C>.
          </>
        ) : m?.bad ? (
          <>
            Im Feld steht noch dein Text, aber <C>value</C> ist leer. Nur <C>badInput</C> verrät den Unterschied.
          </>
        ) : m?.value ? (
          'Das ist eine gültige Zahl. Der Wert kommt als Text an.'
        ) : (
          'Das Feld ist leer und gültig.'
        )
      }
      details={[{ label: 'HTML', content: <MiniCode lang="html" code={cleanHtml(NUMBER_HTML)} /> }]}
    >
      <LivePreview key={frameKey} title="Vorschau: Zahlenfeld" html={NUMBER_HTML} css={FORM_CSS} minHeight={58} onRender={onRender} />
      <Facts
        items={[
          { label: <C>feld.value</C>, value: m ? <Val>{q(m.value)}</Val> : '…' },
          { label: <C>validity.badInput</C>, value: m ? <Val>{String(m.bad)}</Val> : '…', tone: m?.bad ? 'bad' : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Datum und Zeitzone ---------- */

type Zone = 'America/New_York' | 'Europe/Berlin' | 'UTC';
const ZONES = [
  { value: 'America/New_York' as const, label: 'New York' },
  { value: 'Europe/Berlin' as const, label: 'Berlin' },
  { value: 'UTC' as const, label: 'UTC' },
];
const DATE_HTML = `<form>
  <label>Tag
    <input type="date" value="2026-02-28" data-keep="tag">
  </label>
</form>`;

export function DateZoneDemo() {
  const [zone, setZone] = useState<Zone>('America/New_York');
  const [m, setM] = useState<{ value: string; date: Date | null } | null>(null);

  const { onRender, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const el = doc.querySelector('input');
      if (el) setM({ value: el.value, date: el.valueAsDate });
    },
  });

  const show = (timeZone: string) => m?.date?.toLocaleDateString('de-DE', { timeZone }) ?? 'null';
  const shifted = !!m?.date && show(zone) !== show('UTC');
  return (
    <MiniPlayground
      title="Welcher Tag wird angezeigt?"
      task="Wechsle den Ort und vergleich die letzte Zeile mit dem Datum im Feld."
      onReset={() => {
        setZone('America/New_York');
        resetForm();
      }}
      controls={<Segmented label="Zeitzone der Ausgabe" value={zone} options={ZONES} onChange={setZone} />}
      result={
        m && !m.date ? (
          <>
            Ohne Datum liefert <C>valueAsDate</C> den Wert <C>null</C>.
          </>
        ) : shifted ? (
          'Mitternacht in UTC ist in New York noch der Abend davor. Deshalb steht dort der Vortag.'
        ) : zone === 'UTC' ? (
          'In UTC stimmt der Tag immer. Gib Werte aus einem Datumsfeld so aus.'
        ) : (
          'In Berlin ist es dann schon 1 oder 2 Uhr am selben Tag. Der Fehler fällt also nicht auf.'
        )
      }
      details={[
        {
          label: 'Code',
          content: <MiniCode lang="text" label="JavaScript" code={`feld.valueAsDate\n  .toLocaleDateString('de-DE', {\n    timeZone: '${zone}',\n  });`} />,
        },
      ]}
    >
      <LivePreview key={frameKey} title="Vorschau: Datumsfeld" html={DATE_HTML} css={FORM_CSS} minHeight={58} onRender={onRender} />
      <Facts
        items={[
          { label: <C>feld.value</C>, value: m ? <Val>{q(m.value)}</Val> : '…' },
          { label: 'valueAsDate in UTC', value: m ? <Val>{m.date ? m.date.toISOString().slice(0, 16).replace('T', ', ') : 'null'}</Val> : '…' },
          { label: 'Angezeigter Tag', value: m ? show(zone) : '…', tone: shifted ? 'bad' : undefined },
        ]}
      />
    </MiniPlayground>
  );
}
