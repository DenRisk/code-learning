'use client';

import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/entities.css';

// Vier kleine Demos zur Lektion „Zeichenreferenzen“. Eingaben parst der Browser mit DOMParser in einem eigenen
// Dokument, in dem keine Skripte laufen. Auf der Lern-Seite erscheinen sie nur als Text.

type Ctx = 'text' | 'attr';

/** DOMParser gibt es nur im Browser. Beim statischen Export wird zuerst ohne Ergebnis gerendert. */
function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

/** Was kommt an, wenn dieser Quelltext in <p>…</p> bzw. title="…" steht? */
function parseValue(source: string, ctx: Ctx): string {
  const markup = ctx === 'text' ? `<p>${source}</p>` : `<span title="${source}"></span>`;
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${markup}`, 'text/html');
  return (ctx === 'text' ? doc.body.textContent : doc.querySelector('span')?.getAttribute('title')) ?? '';
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="pg-field">
      <label htmlFor={id} className="pg-field-head">
        {label}
      </label>
      <input
        id={id}
        type="text"
        className="ent-input"
        value={value}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/* ---------- 1. Dieselbe Referenz im Text und im Attribut ---------- */

const REFS: { input: string; result: ReactNode }[] = [
  {
    input: '?a=1&copy=2',
    result: (
      <>
        Im Attribut folgt auf <code>{'&copy'}</code> ein <code>=</code>, deshalb bleibt alles stehen. Im Text wird daraus ©.
      </>
    ),
  },
  {
    input: '&copy2026',
    result: 'Im Attribut folgt eine Ziffer, deshalb bleibt alles stehen. Im Text wird daraus ©.',
  },
  {
    input: '&copy 2026',
    result: 'Danach kommt ein Leerzeichen. Die Sonderregel für Attribute greift nicht, und beide Male entsteht ©.',
  },
  {
    input: '&notit;',
    result: (
      <>
        Im Text nimmt der Parser den längsten bekannten Namen, das ist <code>not</code>. Im Attribut bleibt alles stehen.
      </>
    ),
  },
  {
    input: '&foo;',
    result: 'Diesen Namen gibt es nicht. Der Parser lässt ihn stehen, gültig ist das aber nicht.',
  },
  {
    input: '?a=1&amp;copy=2',
    result: (
      <>
        Mit <code>{'&amp;'}</code> kommt beide Male genau das an, was du meinst. So ist es richtig.
      </>
    ),
  },
];
const OWN = 'eigene';

export function TextOderAttributDemo() {
  const [input, setInput] = useState(REFS[0].input);
  const ready = useReady();
  const m = useMemo(() => (ready ? { text: parseValue(input, 'text'), attr: parseValue(input, 'attr') } : null), [ready, input]);
  const preset = REFS.find((r) => r.input === input);
  return (
    <MiniPlayground
      title="Im Text anders als im Attribut"
      task="Wähle ein Beispiel oder schreib selbst etwas. Wird aus dem Namen ein Zeichen?"
      onReset={() => setInput(REFS[0].input)}
      controls={
        <>
          <Select
            label="Beispiel"
            value={preset ? preset.input : OWN}
            options={[...REFS.map((r) => ({ value: r.input, label: r.input })), { value: OWN, label: 'eigene Eingabe' }]}
            onChange={(v) => setInput(v === OWN ? '&euro und &euro;' : v)}
          />
          <TextField label="Im Quelltext steht" value={input} onChange={setInput} />
        </>
      }
      result={
        preset
          ? preset.result
          : m && (m.text === m.attr ? 'Im Text und im Attribut kommt dasselbe an.' : 'Im Text kommt etwas anderes an als im Attribut.')
      }
      details={[
        {
          label: 'Code',
          content: <MiniCode lang="text" code={`<p>${input}</p>\n<span title="${input}"></span>`} label="Das liest der Parser" />,
        },
      ]}
    >
      <dl className="ent-out">
        <div>
          <dt>Kommt im Text an</dt>
          <dd>{m?.text ?? '…'}</dd>
        </div>
        <div>
          <dt>Kommt im Attribut an</dt>
          <dd>{m?.attr ?? '…'}</dd>
        </div>
      </dl>
    </MiniPlayground>
  );
}

/* ---------- 2. Was musst du maskieren? ---------- */

const ESC_START = 'Tag <b> & "Zitat" &copy';
const CTX_OPTIONS = [
  { value: 'text' as const, label: 'Text' },
  { value: 'attr' as const, label: 'Attribut "…"' },
];

export function MaskierenDemo() {
  const [value, setValue] = useState(ESC_START);
  const [ctx, setCtx] = useState<Ctx>('text');
  const ready = useReady();
  // Sichere Vereinfachung: jedes & maskieren, dazu < im Text bzw. " im Attribut
  const masked =
    ctx === 'text' ? value.replace(/&/g, '&amp;').replace(/</g, '&lt;') : value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  const m = useMemo(() => {
    if (!ready) return null;
    const doc = new DOMParser().parseFromString('<!DOCTYPE html><body>', 'text/html');
    const el = doc.createElement(ctx === 'text' ? 'p' : 'span');
    if (ctx === 'text') el.textContent = value;
    else el.setAttribute('title', value);
    return { raw: parseValue(value, ctx), back: parseValue(masked, ctx), browser: el.outerHTML };
  }, [ready, value, masked, ctx]);

  return (
    <MiniPlayground
      title="Was musst du maskieren?"
      task="Wechsle zwischen Text und Attribut. Welche Zeichen werden ersetzt?"
      onReset={() => {
        setValue(ESC_START);
        setCtx('text');
      }}
      controls={
        <>
          <TextField label="Dein Text" value={value} onChange={setValue} />
          <Segmented label="Er steht in" value={ctx} options={CTX_OPTIONS} onChange={setCtx} />
        </>
      }
      result={
        m &&
        (m.back !== value
          ? 'Auch maskiert kommt der Text etwas verändert an.'
          : m.raw === value
            ? 'Dieser Text kommt auch ohne Maskieren heil an. Maskiert bist du immer auf der sicheren Seite.'
            : 'Ohne Maskieren kommt etwas anderes an. Maskiert stimmt der Text genau.')
      }
      details={[
        {
          label: 'So schreibt es der Browser',
          content: (
            <>
              <MiniCode lang="text" code={m?.browser ?? ''} label="outerHTML" />
              <p>Beim Ausgeben ersetzt der Browser mehr Zeichen, als nötig wäre.</p>
            </>
          ),
        },
      ]}
    >
      <dl className="ent-out">
        <div>
          <dt>Maskiert schreibst du</dt>
          <dd>{masked}</dd>
        </div>
        <div>
          <dt>Ohne Maskieren kommt an</dt>
          <dd>{m ? m.raw || '(nichts)' : '…'}</dd>
        </div>
      </dl>
    </MiniPlayground>
  );
}

/* ---------- 3. Umbruch: nbsp, shy, wbr ---------- */

type Breaker = 'nbsp' | 'shy' | 'wbr';
const BREAK_OPTIONS = [
  { value: 'nbsp' as const, label: '&nbsp;' },
  { value: 'shy' as const, label: '&shy;' },
  { value: 'wbr' as const, label: '<wbr>' },
];
const BREAK_TEXT: Record<Breaker, [string, string]> = {
  nbsp: ['Tempo <b>30 km/h</b> gilt', 'Tempo <b>30&nbsp;km/h</b> gilt'],
  shy: ['<b>Donaudampfschifffahrt</b>', '<b>Donau&shy;dampf&shy;schiff&shy;fahrt</b>'],
  wbr: ['<b>kunden_adressen_export</b>', '<b>kunden_<wbr>adressen_<wbr>export</b>'],
};

export function UmbruchDemo() {
  const [kind, setKind] = useState<Breaker>('nbsp');
  const [width, setWidth] = useState(150);
  /** Liegt das fette Stück auf mehreren Zeilen? [ohne, mit] */
  const [split, setSplit] = useState<[boolean, boolean] | null>(null);
  const [without, withRef] = BREAK_TEXT[kind];
  const name = BREAK_OPTIONS.find((o) => o.value === kind)!.label;
  const html = `<small>ohne ${name.replace('&', '&amp;').replace('<', '&lt;')}</small>
<p>${without}</p>
<small>mit ${name.replace('&', '&amp;').replace('<', '&lt;')}</small>
<p>${withRef}</p>`;
  const css = `p {
  width: ${width}px;
  margin: 2px 0 10px;
  outline: 1px dashed #5b4a63;
}

b {
  font-weight: 400;
  background: #fde7c8;
}`;

  const onRender = useCallback((doc: Document) => {
    const [a, b] = Array.from(doc.querySelectorAll('b'));
    if (a && b) setSplit([a.getClientRects().length > 1, b.getClientRects().length > 1]);
  }, []);

  let result: ReactNode = 'Die Vorschau wird geladen.';
  if (split && kind === 'nbsp') {
    result = split[0]
      ? 'Oben trennt der Umbruch 30 und km/h. Unten bleiben sie zusammen.'
      : 'Gerade stehen 30 und km/h auch oben zusammen. Zieh weiter, bis sie sich trennen.';
  } else if (split && kind === 'shy') {
    result = split[1]
      ? 'Oben ragt das Wort aus dem Kasten. Unten trennt es der Browser mit Bindestrich.'
      : 'Das Wort passt in die Zeile. Von den Trennstellen ist nichts zu sehen.';
  } else if (split) {
    result = split[1]
      ? 'Oben ragt der Name aus dem Kasten. Unten bricht er um, ohne Bindestrich.'
      : 'Der Name passt in die Zeile. Die Umbruchstellen bleiben ungenutzt.';
  }

  return (
    <MiniPlayground
      title="Wo darf die Zeile umbrechen?"
      task="Zieh den Kasten schmaler und vergleich oben mit unten."
      onReset={() => {
        setKind('nbsp');
        setWidth(150);
      }}
      controls={
        <>
          <Segmented label="Schreibweise" value={kind} options={BREAK_OPTIONS} onChange={setKind} />
          <Slider label="Breite des Kastens" value={width} min={90} max={240} step={5} unit="px" onChange={setWidth} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={`<p>${without}</p>\n<p>${withRef}</p>`} /> }]}
    >
      <LivePreview title={`Vorschau: Text ohne und mit ${name}`} html={html} css={css} minHeight={190} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 4. Unsichtbare Zeichen ---------- */

type Hidden = 'nichts' | 'zwsp' | 'shy' | 'nbsp';
const HIDDEN_OPTIONS = [
  { value: 'nichts' as const, label: 'nichts' },
  { value: 'zwsp' as const, label: 'U+200B in der Mitte' },
  { value: 'shy' as const, label: 'U+00AD in der Mitte' },
  { value: 'nbsp' as const, label: 'U+00A0 am Ende' },
];
const HIDDEN_TEXT: Record<Hidden, string> = {
  nichts: 'Passwort',
  zwsp: 'Pass\u200Bwort',
  shy: 'Pass\u00ADwort',
  nbsp: 'Passwort\u00A0',
};
const codePoint = (ch: string) => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`;

export function UnsichtbarDemo() {
  const [kind, setKind] = useState<Hidden>('zwsp');
  const [show, setShow] = useState(false);
  const text = HIDDEN_TEXT[kind];
  const same = text === 'Passwort';
  const trimmed = text.trim() === 'Passwort';
  return (
    <MiniPlayground
      title="Sieht gleich aus, ist es aber nicht"
      task="Such das versteckte Zeichen. Mach es danach sichtbar."
      onReset={() => {
        setKind('zwsp');
        setShow(false);
      }}
      controls={
        <>
          <Select label="Versteckt im Wort" value={kind} options={HIDDEN_OPTIONS} onChange={setKind} />
          <Toggle label="Unsichtbares anzeigen" checked={show} onChange={setShow} />
        </>
      }
      result={
        same
          ? 'Beide Wörter sind wirklich gleich.'
          : trimmed
            ? 'Der Vergleich schlägt fehl. trim() hilft, denn es entfernt U+00A0 am Rand.'
            : 'Der Vergleich schlägt fehl, und trim() hilft nicht.'
      }
    >
      <p className="ent-word">
        {Array.from(text).map((ch, i) =>
          show && /[\u200B\u00AD\u00A0]/.test(ch) ? (
            <span key={i} className="ent-chip">
              {codePoint(ch)}
            </span>
          ) : (
            ch
          ),
        )}
      </p>
      <Facts
        items={[
          { label: <code>text === &apos;Passwort&apos;</code>, value: String(same), tone: same ? 'good' : 'bad' },
          { label: <code>text.length</code>, value: text.length },
          { label: <code>text.trim() === &apos;Passwort&apos;</code>, value: String(trimmed), tone: trimmed ? 'good' : 'bad' },
        ]}
      />
    </MiniPlayground>
  );
}
