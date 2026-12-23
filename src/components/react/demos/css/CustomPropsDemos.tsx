'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „Custom Properties“. Alle Werte misst der Browser in der Vorschau.

const ROOT = '#c21366';
const CARD = '#0e5c4b';
const FALLBACK = '#2f5fb3';
const INITIAL = '#a8380b';
const CARD_TEXT = '#5b4a63';

// Nur zur Darstellung, steht nicht im gezeigten Code
const VISUAL = `body{padding:12px;background:#f7f2f5}
.card{padding:12px 14px;border-radius:10px;background:#fff;box-shadow:0 0 0 1px #d9cde0}
.card p{margin:0 0 8px;font-size:14px}
.button{display:inline-block;padding:5px 12px;border-radius:8px;font-weight:700;font-size:15px}
footer{margin-top:10px;padding-left:14px;font-size:14px}
footer a{font-weight:700}`;

const show = (v: string | undefined) => (v === undefined ? '…' : v.trim() === '' ? '(leer)' : v.trim());

/** Liest --accent an einem Element der Vorschau */
const accentOf = (doc: Document, selector: string) => {
  const el = doc.querySelector(selector);
  return el && doc.defaultView ? doc.defaultView.getComputedStyle(el).getPropertyValue('--accent') : '';
};

/* ---------- 1. Der nächste Vorfahre gewinnt ---------- */

type Where = 'root' | 'card' | 'both';

const WHERE_RESULT: Record<Where, ReactNode> = {
  root: (
    <>
      Nur <code>:root</code> setzt einen Wert. Button und Link erben ihn beide.
    </>
  ),
  card: (
    <>
      Der Button erbt von <code>.card</code>. Beim Link kommt nichts an, denn er liegt nicht in der Karte.
    </>
  ),
  both: (
    <>
      Der Button nimmt den Wert von <code>.card</code>, weil sie näher ist. Der Link erbt weiter von <code>:root</code>.
    </>
  ),
};

const INHERIT_HTML = `<div class="card">
  <p>Karte</p>
  <span class="button">Button</span>
</div>
<footer>
  <a>Link im Footer</a>
</footer>`;

export function CustomPropsInheritDemo() {
  const [where, setWhere] = useState<Where>('root');
  const [m, setM] = useState<{ root: string; card: string; button: string; link: string } | null>(null);
  const rules: string[] = [];
  if (where !== 'card') rules.push(`:root {\n  --accent: ${ROOT};\n}`);
  if (where !== 'root') rules.push(`.card {\n  --accent: ${CARD};\n}`);
  rules.push('.button, a {\n  color: var(--accent);\n}');
  const css = rules.join('\n\n');

  const onRender = useCallback((doc: Document) => {
    setM({ root: accentOf(doc, 'html'), card: accentOf(doc, '.card'), button: accentOf(doc, '.button'), link: accentOf(doc, 'a') });
  }, []);

  return (
    <MiniPlayground
      title="Woher kommt die Farbe?"
      task="Button und Link lesen beide var(--accent). Sag vorher, welche Farbe sie bekommen."
      onReset={() => setWhere('root')}
      controls={
        <Segmented
          label="--accent steht an"
          value={where}
          options={[
            { value: 'root', label: ':root' },
            { value: 'card', label: '.card' },
            { value: 'both', label: 'beiden' },
          ]}
          onChange={setWhere}
        />
      }
      result={WHERE_RESULT[where]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Button in der Karte, Link im Footer" html={INHERIT_HTML} css={`${VISUAL}\n${css}`} minHeight={140} onRender={onRender} />
      <Facts
        items={[
          { label: <>--accent an :root</>, value: show(m?.root) },
          { label: <>--accent an .card</>, value: show(m?.card) },
          { label: <>--accent am Button</>, value: show(m?.button) },
          { label: <>--accent am Link</>, value: show(m?.link) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Token-Folge: Zahl und Einheit ---------- */

type Pad = 'unit' | 'calc';

export function CustomPropsUnitDemo() {
  const [size, setSize] = useState(20);
  const [pad, setPad] = useState<Pad>('unit');
  const [m, setM] = useState<string | null>(null);
  const css = `:root {
  --size: ${size};
}

.box {
  padding: ${pad === 'unit' ? 'var(--size)px' : 'calc(var(--size) * 1px)'};
}`;
  const visual = `body{padding:12px}
.box{width:fit-content;border-radius:8px;background:#f3c2d6}
.box span{display:block;padding:4px 10px;background:#fff;box-shadow:0 0 0 1px #5b4a63}`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector('.box');
    if (box && doc.defaultView) setM(doc.defaultView.getComputedStyle(box).paddingTop);
  }, []);

  return (
    <MiniPlayground
      title="Zahl plus Einheit"
      task="Beweg den Regler. Wechsle dann die Schreibweise und beweg ihn noch einmal."
      onReset={() => {
        setSize(20);
        setPad('unit');
      }}
      controls={
        <>
          <Segmented
            label="padding"
            value={pad}
            options={[
              { value: 'unit', label: 'var(--size)px' },
              { value: 'calc', label: 'mit calc()' },
            ]}
            onChange={setPad}
          />
          <Slider label="--size" value={size} min={5} max={30} onChange={setSize} />
        </>
      }
      result={
        pad === 'unit' ? (
          <>
            Der Browser sieht die Zahl <code>{size}</code> und danach das Wort <code>px</code>. Das ist keine Länge, das Padding
            bleibt 0.
          </>
        ) : (
          <>
            <code>calc()</code> multipliziert {size} mit <code>1px</code>. Das ergibt eine echte Länge.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Box, das Padding ist rosa" html={'<div class="box"><span>Inhalt</span></div>'} css={`${visual}\n${css}`} minHeight={118} onRender={onRender} />
      <Facts items={[{ label: 'padding (gemessen)', value: m ?? '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Wann springt der Fallback ein? ---------- */

type FbValue = 'color' | 'px' | 'none';

function fallbackResult(value: FbValue, fallback: boolean): ReactNode {
  if (value === 'color') return fallback ? 'Der Wert passt. Der Fallback bleibt ungenutzt.' : 'Der Wert passt. Ein Fallback ist nicht nötig.';
  if (value === 'none')
    return fallback ? (
      <>
        <code>--accent</code> fehlt. Genau dafür ist der Fallback da: Text und Rahmen werden blau.
      </>
    ) : (
      <>
        <code>--accent</code> fehlt, und es gibt keinen Ersatz. Der Text erbt die Farbe von <code>.card</code>, der Rahmen ist weg.
      </>
    );
  return fallback ? (
    <>
      <strong>Der Fallback hilft nicht.</strong> <code>--accent</code> hat ja einen Wert, nur den falschen. Der Text erbt die
      Farbe von <code>.card</code>, der Rahmen ist weg.
    </>
  ) : (
    <>
      <code>20px</code> ist keine Farbe. Der Text erbt die Farbe von <code>.card</code>, der Rahmen ist weg.
    </>
  );
}

export function CustomPropsFallbackDemo() {
  const [value, setValue] = useState<FbValue>('color');
  const [fallback, setFallback] = useState(true);
  const [m, setM] = useState<{ accent: string; color: string; border: string } | null>(null);
  const use = fallback ? `var(--accent, ${FALLBACK})` : 'var(--accent)';
  const css = `.card {
${value === 'none' ? '  /* --accent fehlt */' : `  --accent: ${value === 'px' ? '20px' : ROOT};`}
  color: ${CARD_TEXT};
}

.button {
  color: ${use};
  border: 2px solid ${use};
}`;

  const onRender = useCallback((doc: Document) => {
    const btn = doc.querySelector('.button');
    if (!btn || !doc.defaultView) return;
    const cs = doc.defaultView.getComputedStyle(btn);
    setM({
      accent: cs.getPropertyValue('--accent'),
      color: cs.color,
      border: cs.borderTopStyle === 'none' ? 'keiner' : `${cs.borderTopWidth} ${cs.borderTopStyle}`,
    });
  }, []);

  return (
    <MiniPlayground
      title="Wann springt der Fallback ein?"
      task="Der Fallback ist blau. Finde heraus, bei welchem Wert du ihn siehst."
      onReset={() => {
        setValue('color');
        setFallback(true);
      }}
      controls={
        <>
          <Segmented
            label="--accent"
            value={value}
            options={[
              { value: 'color', label: ROOT },
              { value: 'px', label: '20px' },
              { value: 'none', label: 'fehlt' },
            ]}
            onChange={setValue}
          />
          <Toggle label="Fallback in var()" checked={fallback} onChange={setFallback} />
        </>
      }
      result={fallbackResult(value, fallback)}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Karte mit Button"
        html={'<div class="card">\n  <p>Text der Karte</p>\n  <span class="button">Button</span>\n</div>'}
        css={`${VISUAL}\n${css}`}
        minHeight={110}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: '--accent am Button', value: show(m?.accent) },
          { label: 'Textfarbe', value: m?.color ?? '…' },
          { label: 'Rahmen', value: m?.border ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Mit @property registriert ---------- */

type Reg = 'off' | 'true' | 'false';
type RegValue = 'color' | 'px';

const TYPED_RESULT: Record<Reg, Record<RegValue, ReactNode>> = {
  off: {
    color: 'Ohne Typ bleibt der Wert Text. Der Button erbt ihn genau so, wie er im CSS steht.',
    px: (
      <>
        Ohne Typ prüft niemand den Wert. <code>20px</code> kommt beim Button an, und erst <code>color</code> scheitert daran.
      </>
    ),
  },
  true: {
    color: (
      <>
        Der Browser kennt den Typ und rechnet die Farbe in <code>rgb()</code> um. Der Button erbt das Ergebnis.
      </>
    ),
    px: (
      <>
        <code>20px</code> ist keine Farbe und wird schon an <code>.card</code> abgelehnt. Überall gilt der <code>initial-value</code>.
      </>
    ),
  },
  false: {
    color: (
      <>
        Die Karte hat ihre Farbe, aber der Button erbt nichts. Er bekommt den <code>initial-value</code>.
      </>
    ),
    px: (
      <>
        <code>20px</code> wird abgelehnt, und vererbt wird auch nichts. Beide haben den <code>initial-value</code>.
      </>
    ),
  },
};

export function CustomPropsTypedDemo() {
  const [reg, setReg] = useState<Reg>('off');
  const [value, setValue] = useState<RegValue>('px');
  const [m, setM] = useState<{ card: string; button: string; color: string } | null>(null);
  const css = `${
    reg === 'off'
      ? ''
      : `@property --accent {
  syntax: '<color>';
  inherits: ${reg};
  initial-value: ${INITIAL};
}

`
  }.card {
  --accent: ${value === 'px' ? '20px' : CARD};
  color: ${CARD_TEXT};
}

.button {
  color: var(--accent);
}`;

  const onRender = useCallback((doc: Document) => {
    const btn = doc.querySelector('.button');
    if (!btn || !doc.defaultView) return;
    setM({ card: accentOf(doc, '.card'), button: accentOf(doc, '.button'), color: doc.defaultView.getComputedStyle(btn).color });
  }, []);

  return (
    <MiniPlayground
      title="Was ändert ein Typ?"
      task="Registriere --accent als Farbe. Was passiert mit dem falschen Wert 20px?"
      onReset={() => {
        setReg('off');
        setValue('px');
      }}
      controls={
        <>
          <Segmented
            label="@property mit inherits"
            value={reg}
            options={[
              { value: 'off', label: 'keine Regel' },
              { value: 'true', label: 'true' },
              { value: 'false', label: 'false' },
            ]}
            onChange={setReg}
          />
          <Segmented
            label="--accent an .card"
            value={value}
            options={[
              { value: 'px', label: '20px' },
              { value: 'color', label: CARD },
            ]}
            onChange={setValue}
          />
        </>
      }
      result={TYPED_RESULT[reg][value]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Button in einer Karte"
        html={'<div class="card"><span class="button">Button</span></div>'}
        css={`${VISUAL}\n${css}`}
        minHeight={80}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: '--accent an .card', value: show(m?.card) },
          { label: '--accent am Button', value: show(m?.button) },
          { label: 'Textfarbe des Buttons', value: m?.color ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}
