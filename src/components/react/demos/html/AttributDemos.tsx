'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/html-attributes.css';

// Vier kleine Demos zur Lektion „Elemente und Attribute“. Die Lern-Seite ändert und misst echte Elemente
// im Vorschau-iframe (sandbox ohne allow-scripts, im iframe läuft kein Skript).

/** Werte so zeigen wie die Konsole: Strings in Anführungszeichen */
const fmt = (v: unknown) => (typeof v === 'string' ? JSON.stringify(v) : String(v));

/* ---------- 1. Startwert und aktueller Wert ---------- */

const FIELD_HTML = '<form><label for="name">Name</label> <input id="name" value="Anna"></form>';
const FIELD_CSS = `form { margin: 0; }

input {
  width: 9em;
  padding: 4px 8px;
  font: inherit;
}`;
const FIELD_START = 'Noch ist nichts passiert. Attribut und Property sagen beide „Anna“.';

type FieldAction = 'prop' | 'attr' | 'reset';
const FIELD_ACTIONS: { id: FieldAction; code: string }[] = [
  { id: 'prop', code: "input.value = 'Ben'" },
  { id: 'attr', code: "input.setAttribute('value', 'Carla')" },
  { id: 'reset', code: 'input.form.reset()' },
];

export function StartwertDemo() {
  const [m, setM] = useState<{ attr: string; prop: string; outer: string } | null>(null);
  const [result, setResult] = useState(FIELD_START);
  const docRef = useRef<Document | null>(null);
  // Das dirty value flag kann JavaScript nicht lesen. Wir leiten es aus den Aktionen ab.
  const dirty = useRef(false);
  const hooked = useRef(new WeakSet<Document>());

  const field = () => docRef.current?.getElementById('name') as HTMLInputElement | null | undefined;

  const measure = useCallback(() => {
    const el = docRef.current?.getElementById('name') as HTMLInputElement | null | undefined;
    if (el) setM({ attr: fmt(el.getAttribute('value')), prop: fmt(el.value), outer: el.outerHTML });
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        // Die Listener hängt die Lern-Seite an, im iframe selbst läuft kein Skript
        doc.addEventListener('input', () => {
          dirty.current = true;
          setResult('Dein Tippen ändert nur die Property. Das Attribut bleibt, wie es war.');
          measure();
        });
        doc.addEventListener('submit', (e) => e.preventDefault());
      }
      measure();
    },
    [measure],
  );

  const run = (id: FieldAction) => {
    const el = field();
    if (!el) return;
    if (id === 'prop') {
      el.value = 'Ben';
      dirty.current = true;
      setResult('Im Feld steht „Ben“. Geändert hat sich nur die Property, das Attribut bleibt.');
    } else if (id === 'attr') {
      el.setAttribute('value', 'Carla');
      setResult(
        dirty.current
          ? `Im Attribut steht „Carla“. Das Feld wurde schon geändert und bleibt bei „${el.value}“.`
          : 'Attribut und Feld stehen beide auf „Carla“. Das klappt, solange niemand das Feld geändert hat.',
      );
    } else {
      el.form?.reset();
      dirty.current = false;
      setResult('Das Feld zeigt wieder den Startwert aus dem Attribut.');
    }
    measure();
  };

  return (
    <MiniPlayground
      title="Startwert oder aktueller Wert?"
      task="Klick zuerst auf setAttribute. Setz dann zurück, tipp etwas ins Feld und klick noch einmal darauf."
      onReset={() => {
        dirty.current = false;
        setResult(FIELD_START);
        if (docRef.current) docRef.current.body.innerHTML = FIELD_HTML;
        measure();
      }}
      controls={
        <div className="ha-actions">
          {FIELD_ACTIONS.map((a) => (
            <button key={a.id} type="button" className="ha-act" onClick={() => run(a.id)}>
              <code>{a.code}</code>
            </button>
          ))}
        </div>
      }
      result={result}
      details={[
        {
          label: 'HTML jetzt',
          content: (
            <>
              <MiniCode lang="html" code={m?.outer ?? ''} label="input.outerHTML" />
              <p>
                <code>outerHTML</code> zeigt nur Attribute. Ob das Feld schon geändert wurde, kann JavaScript nicht abfragen. Die
                Demo merkt es sich aus deinen Aktionen.
              </p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Textfeld Name" html={FIELD_HTML} css={FIELD_CSS} minHeight={66} onRender={onRender} />
      <Facts
        items={[
          { label: <>Attribut <code>value</code></>, value: m?.attr ?? '…' },
          { label: <>Property <code>input.value</code></>, value: m?.prop ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Was bedeutet "false"? ---------- */

type AttrValue = 'fehlt' | 'leer' | 'true' | 'false';
const VALUE_OPTIONS = [
  { value: 'fehlt' as const, label: 'fehlt' },
  { value: 'leer' as const, label: 'leer' },
  { value: 'true' as const, label: '"true"' },
  { value: 'false' as const, label: '"false"' },
];

const VALUE_RESULT: Record<AttrValue, ReactNode> = {
  fehlt: 'Ohne Attribut ist alles aus.',
  leer: 'Alle drei sind an. Der Name allein reicht.',
  true: (
    <>
      Alle drei sind an. Erlaubt ist <code>&quot;true&quot;</code> aber nur bei <code>contenteditable</code>.
    </>
  ),
  false: (
    <>
      Nur <code>contenteditable</code> kennt den Wert <code>&quot;false&quot;</code>. Die beiden anderen sind trotzdem an.
    </>
  ),
};

const VALUE_CSS = `button {
  font: inherit;
}

p, div {
  margin: 8px 0 0;
}

div {
  padding: 2px 8px;
  border: 1px dashed #5b4a63;
}`;

export function FalseWertDemo() {
  const [value, setValue] = useState<AttrValue>('fehlt');
  const [m, setM] = useState<{ disabled: boolean; hidden: boolean; editable: boolean } | null>(null);
  const attr = (name: string) => (value === 'fehlt' ? '' : value === 'leer' ? ` ${name}` : ` ${name}="${value}"`);
  const html = `<button${attr('disabled')}>Speichern</button>
<p${attr('hidden')}>Hinweis</p>
<div${attr('contenteditable')}>Notiz</div>`;

  const onRender = useCallback((doc: Document) => {
    const btn = doc.querySelector('button');
    const p = doc.querySelector('p');
    const div = doc.querySelector('div');
    const win = doc.defaultView;
    if (!btn || !p || !div || !win) return;
    setM({ disabled: btn.disabled, hidden: win.getComputedStyle(p).display === 'none', editable: div.isContentEditable });
  }, []);

  return (
    <MiniPlayground
      title={'Schaltet "false" etwas aus?'}
      task="Alle drei Elemente bekommen denselben Wert. Rate vorher, was bei &quot;false&quot; passiert."
      onReset={() => setValue('fehlt')}
      controls={<Segmented label="Wert des Attributs" value={value} options={VALUE_OPTIONS} onChange={setValue} />}
      result={VALUE_RESULT[value]}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={html} /> }]}
    >
      <LivePreview title="Vorschau: Button, Hinweis und Notiz" html={html} css={VALUE_CSS} minHeight={134} onRender={onRender} />
      <Facts
        items={[
          { label: <>Button, <code>disabled</code></>, value: m ? (m.disabled ? 'gesperrt' : 'aktiv') : '…' },
          { label: <>Hinweis, <code>hidden</code></>, value: m ? (m.hidden ? 'versteckt' : 'sichtbar') : '…' },
          { label: <>Notiz, <code>contenteditable</code></>, value: m ? (m.editable ? 'bearbeitbar' : 'fest') : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. hidden gegen eigenes display ---------- */

export function HiddenDisplayDemo() {
  const [hidden, setHidden] = useState(true);
  const [flex, setFlex] = useState(false);
  const [fix, setFix] = useState(false);
  const [display, setDisplay] = useState<string | null>(null);
  const html = `<div class="panel"${hidden ? ' hidden' : ''}>Inhalt vom Panel</div>`;
  const css = `.panel {
${flex ? '  display: flex;\n' : ''}  padding: 6px 10px;
  border: 2px solid #7a5aa6;
}${fix ? '\n\n.panel[hidden] {\n  display: none;\n}' : ''}`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector('.panel');
    if (el && doc.defaultView) setDisplay(doc.defaultView.getComputedStyle(el).display);
  }, []);

  const result = !hidden ? (
    <>
      Ohne <code>hidden</code> ist das Panel zu sehen.
    </>
  ) : flex && !fix ? (
    <>
      Das Panel ist zu sehen, obwohl <code>hidden</code> da ist. Dein <code>display: flex</code> hat Vorrang.
    </>
  ) : flex ? (
    <>
      Wieder versteckt. Die Regel für <code>.panel[hidden]</code> gewinnt gegen <code>.panel</code>.
    </>
  ) : (
    <>
      Versteckt. {fix ? 'Dafür reicht schon das Stylesheet des Browsers.' : 'Das Stylesheet des Browsers setzt display: none.'}
    </>
  );

  return (
    <MiniPlayground
      title="Versteckt hidden das Panel?"
      task="Schalte display: flex ein. Hol das Verstecken danach mit der letzten Regel zurück."
      onReset={() => {
        setHidden(true);
        setFlex(false);
        setFix(false);
      }}
      controls={
        <>
          <Toggle label="Attribut hidden" checked={hidden} onChange={setHidden} />
          <Toggle label=".panel { display: flex }" checked={flex} onChange={setFlex} />
          <Toggle label=".panel[hidden] { display: none }" checked={fix} onChange={setFix} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={html} />
              <MiniCode lang="css" code={css} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Panel" html={html} css={css} minHeight={74} onRender={onRender} />
      <Facts items={[{ label: <>Berechnetes <code>display</code></>, value: display ?? '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 4. dataset und if ---------- */

type IsNew = 'fehlt' | 'leer' | 'false';
const NEW_OPTIONS = [
  { value: 'fehlt' as const, label: 'fehlt' },
  { value: 'leer' as const, label: 'ohne Wert' },
  { value: 'false' as const, label: '"false"' },
];
const NEW_RESULT: Record<IsNew, ReactNode> = {
  fehlt: (
    <>
      Das Attribut fehlt, also liefert <code>dataset</code> <code>undefined</code>. Beide Abfragen sagen richtig: nicht neu.
    </>
  ),
  leer: (
    <>
      Das Attribut ist da, sein Wert ist aber ein leerer String. Der ist falsy, darum läuft das <code>if</code> nicht.
    </>
  ),
  false: (
    <>
      Der String <code>&quot;false&quot;</code> ist nicht leer, also truthy. Das <code>if</code> läuft, obwohl „false“ dasteht.
    </>
  ),
};
const CARD_CSS = `article {
  padding: 6px 10px;
  border: 1px solid #5b4a63;
}

[data-is-new]::after {
  content: " · NEU";
  font-weight: 700;
}`;

export function DatasetDemo() {
  const [value, setValue] = useState<IsNew>('leer');
  const [m, setM] = useState<{ data: string; truthy: boolean; has: boolean } | null>(null);
  const html = `<article id="card"${value === 'fehlt' ? '' : value === 'leer' ? ' data-is-new' : ' data-is-new="false"'}>Anna</article>`;

  const onRender = useCallback((doc: Document) => {
    const card = doc.getElementById('card');
    if (card) setM({ data: fmt(card.dataset.isNew), truthy: Boolean(card.dataset.isNew), has: card.hasAttribute('data-is-new') });
  }, []);

  return (
    <MiniPlayground
      title="Ist die Karte neu?"
      task="Wechsle den Wert und vergleich die beiden Abfragen."
      onReset={() => setValue('leer')}
      controls={<Segmented label="data-is-new im HTML" value={value} options={NEW_OPTIONS} onChange={setValue} />}
      result={NEW_RESULT[value]}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={html} />
              <MiniCode lang="css" code={CARD_CSS} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Karte Anna" html={html} css={CARD_CSS} minHeight={70} onRender={onRender} />
      <Facts
        items={[
          { label: <code>card.dataset.isNew</code>, value: m?.data ?? '…' },
          { label: <code>if (card.dataset.isNew)</code>, value: m ? (m.truthy ? 'läuft' : 'läuft nicht') : '…' },
          { label: <code>hasAttribute(&apos;data-is-new&apos;)</code>, value: m ? String(m.has) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
