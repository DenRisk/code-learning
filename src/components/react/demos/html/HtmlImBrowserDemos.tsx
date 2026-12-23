'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { DomTree, HtmlSource, parseHtml, PartTitle, toTree, type TreeNode } from './DomTree';
import '../../../../styles/demos/render-path.css';

// Kleine Demos zur Lektion „HTML und seine Rolle im Browser“.
// Gemessen: Bytes (TextEncoder), DOM (DOMParser), CSS-Regeln (CSSStyleSheet), display und Boxen (LivePreview).
// Modell: die Zeitleisten, also wer wann wartet. Sie zeigen Reihenfolgen, keine Zeiten.

interface Box {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Rendered {
  tree: TreeNode[];
  boxes: Box[];
  width: number;
  height: number;
}

/**
 * Der Render Tree lässt sich nicht auslesen. Er ist aus dem DOM und dem gemessenen display abgeleitet.
 * Was fehlt, bleibt durchgestrichen stehen.
 */
function measure(doc: Document): Rendered | null {
  const win = doc.defaultView;
  if (!win) return null;
  const boxes: Box[] = [];
  const walk = (el: Element, parentIn: boolean): TreeNode => {
    const cs = win.getComputedStyle(el);
    const inTree = parentIn && cs.display !== 'none';
    const cls = el.getAttribute('class');
    const name = el.localName + (cls ? `.${cls}` : '');
    if (inTree && el.localName !== 'html' && el.localName !== 'body') {
      const r = el.getBoundingClientRect();
      boxes.push({ name, x: r.x, y: r.y, w: r.width, h: r.height });
    }
    return {
      kind: 'element',
      name,
      attrs: [],
      text: Array.from(el.childNodes, (c) => (c.nodeType === Node.TEXT_NODE ? (c.textContent ?? '').trim() : ''))
        .filter(Boolean)
        .join(' '),
      // Der Kopf der Vorschau enthält nur Hilfs-Elemente der Demo
      children: el.localName === 'head' ? [] : Array.from(el.children, (c) => walk(c, inTree)),
      out: !inTree,
      note: !inTree ? (parentIn ? 'fehlt: display: none' : 'fehlt auch') : cs.visibility === 'hidden' ? 'drin, unsichtbar' : undefined,
    };
  };
  const tree = [walk(doc.documentElement, true)];
  return { tree, boxes, width: doc.documentElement.clientWidth, height: Math.ceil(doc.documentElement.getBoundingClientRect().height) };
}

/* ---------- 1. Die sieben Schritte ---------- */

const TEA_CSS = 'h1 { color: crimson; }';
const TEA_BODY = '<h1>Grüner Tee</h1>\n<p>Aus Japan</p>';
const TEA_HTML = `<style>${TEA_CSS}</style>\n${TEA_BODY}`;
const TEA_PREVIEW_CSS = `body { padding: 12px; }
h1, p { margin: 0 0 8px; }
${TEA_CSS}`;

const STEPS: { name: string; text: ReactNode }[] = [
  { name: 'Antwort', text: 'Das HTML kommt als Bytes an. 3C steht für das Zeichen <.' },
  { name: 'DOM', text: 'Der HTML-Parser hat einen Baum gebaut. html, head und body hat er ergänzt.' },
  { name: 'CSSOM', text: 'Aus <style> sind Regeln geworden. Dazu kommt das eingebaute Stylesheet des Browsers, das man nicht auslesen kann.' },
  { name: 'Render Tree', text: 'Übrig bleibt, was angezeigt wird. Der head fehlt.' },
  { name: 'Layout', text: 'Jede Box hat jetzt Größe und Position. Zu sehen ist auf dem Bildschirm noch nichts.' },
  { name: 'Paint', text: 'Aus den Boxen sind Pixel geworden: Text und Farben.' },
  { name: 'Composite', text: 'Der Browser setzt die Ebenen zusammen. Welche er anlegt, kann eine Seite nicht messen.' },
];

function Wireframe({ m }: { m: Rendered }) {
  return (
    <svg className="rp-wire" viewBox={`0 0 ${Math.max(1, m.width)} ${Math.max(1, m.height)}`} role="img" aria-label="Gemessene Boxen als Rahmen">
      {m.boxes.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} />
          <text x={b.x + 6} y={b.y + b.h / 2 + 4}>
            {b.name}: {Math.round(b.w)} × {Math.round(b.h)} px
          </text>
        </g>
      ))}
    </svg>
  );
}

export function RenderPathStepsDemo() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<{ hex: string; bytes: number; dom: TreeNode[]; rules: string[] } | null>(null);
  const [m, setM] = useState<Rendered | null>(null);

  useEffect(() => {
    const bytes = new TextEncoder().encode(TEA_HTML);
    let rules: string[] = [];
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(TEA_CSS);
      rules = Array.from(sheet.cssRules, (r) => r.cssText);
    } catch {
      // Alte Browser kennen keine konstruierbaren Stylesheets
    }
    setData({
      hex: Array.from(bytes.slice(0, 36), (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' '),
      bytes: bytes.length,
      dom: toTree([parseHtml(`<!DOCTYPE html>${TEA_HTML}`).documentElement]).tree,
      rules,
    });
  }, []);
  const onRender = useCallback((doc: Document) => setM(measure(doc)), []);

  const now = STEPS[step - 1];
  const painted = step >= 6;
  return (
    <MiniPlayground
      title="Vom HTML zum Bild"
      task="Was hat der Browser nach jedem Schritt?"
      onReset={() => setStep(1)}
      controls={<Slider label="Schritt" value={step} min={1} max={7} onChange={setStep} />}
      result={now.text}
      details={[
        {
          label: 'Was ist gemessen?',
          content: (
            <p>
              Bytes, DOM, Regeln und Boxen kommen live aus deinem Browser. Der Render Tree ist aus <code>display</code> abgeleitet. Die
              strenge Reihenfolge ist ein Modell: In echten Browsern greifen die Schritte ineinander.
            </p>
          ),
        },
      ]}
    >
      <HtmlSource code={TEA_HTML} />
      <div className="rp-stage">
        <PartTitle>
          Nach Schritt {step}: {now.name}
        </PartTitle>
        {step === 1 && (
          <p className="rp-hex">
            {data ? `${data.hex} …` : '…'}
            <span>{data ? `${data.bytes} Bytes insgesamt` : ''}</span>
          </p>
        )}
        {step === 2 && <DomTree tree={data?.dom ?? null} label="DOM-Baum" />}
        {step === 3 && (
          <p className="rp-rules">{data ? data.rules.join('\n') || 'Dein Browser kann die Regeln nicht einzeln zeigen.' : '…'}</p>
        )}
        {step === 4 && <DomTree tree={m?.tree ?? null} label="Render Tree" />}
        {step === 5 && m && <Wireframe m={m} />}
        {/* Die Vorschau bleibt immer im Layout, damit sie messbar ist */}
        <div className="mp-view" data-active={painted} inert={!painted}>
          <LivePreview title="Vorschau: die fertige Seite" html={TEA_BODY} css={TEA_PREVIEW_CSS} minHeight={90} onRender={onRender} />
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Was im Render Tree steht ---------- */

type Hide = 'sichtbar' | 'none' | 'hidden';
const HIDE_OPTIONS = [
  { value: 'sichtbar' as const, label: 'nichts (sichtbar)' },
  { value: 'none' as const, label: 'display: none' },
  { value: 'hidden' as const, label: 'visibility: hidden' },
];
const HIDE_RESULT: Record<Hide, ReactNode> = {
  sichtbar: (
    <>
      Alles aus dem <code>body</code> steht im Render Tree. Der <code>head</code> fehlt immer.
    </>
  ),
  none: (
    <>
      <code>.hint</code> fehlt, und das <code>strong</code> darin auch. Im DOM stehen beide weiter.
    </>
  ),
  hidden: (
    <>
      <code>.hint</code> bleibt im Render Tree. Es wird nicht gemalt, hält aber seinen Platz frei.
    </>
  ),
};
const HIDE_HTML = `<h1>Grüner Tee</h1>
<p class="hint">Code: <strong>TEE10</strong></p>
<p>Aus Japan</p>`;

export function RenderPathHideDemo() {
  const [hide, setHide] = useState<Hide>('none');
  const [m, setM] = useState<Rendered | null>(null);
  const decl = hide === 'none' ? 'display: none;' : hide === 'hidden' ? 'visibility: hidden;' : '/* nichts */';
  const css = `body {
  padding: 10px 12px;
}
h1, p {
  margin: 0;
  font-size: 18px;
}
.hint {
  ${decl}
}`;
  const onRender = useCallback((doc: Document) => setM(measure(doc)), []);

  return (
    <MiniPlayground
      title="Was steht im Render Tree?"
      task="Versteck den Hinweis auf zwei Arten. Vergleich Bild und Baum."
      onReset={() => setHide('none')}
      controls={<Select label="Regel für .hint" value={hide} options={HIDE_OPTIONS} onChange={setHide} />}
      result={HIDE_RESULT[hide]}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={HIDE_HTML} />
              <MiniCode lang="css" code={css} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Überschrift, Hinweis und Absatz" html={HIDE_HTML} css={css} minHeight={102} onRender={onRender} />
      <div>
        <PartTitle>Render Tree (aus display abgeleitet)</PartTitle>
        <DomTree tree={m?.tree ?? null} label="Render Tree" />
      </div>
    </MiniPlayground>
  );
}

/* ---------- Zeitleiste (Modell) ---------- */

type Bar = [from: number, to: number];
interface Row {
  label: string;
  tone: 'read' | 'load' | 'run' | 'paint';
  bars: Bar[];
  /** Pause: Der Parser wartet */
  wait?: Bar;
}

function Timeline({ rows, total, label, mark }: { rows: Row[]; total: number; label: string; mark?: { at: number; label: string } }) {
  const pct = (n: number) => `${(n / total) * 100}%`;
  return (
    <div className={mark ? 'rp-time rp-time--mark' : 'rp-time'} role="img" aria-label={label}>
      {rows.map((r, i) => (
        <div key={r.label} className="rp-row">
          <span className="rp-row-label">{r.label}</span>
          <span className="rp-track">
            {r.wait && (
              <span className="rp-bar rp-bar--wait" style={{ left: pct(r.wait[0]), width: pct(r.wait[1] - r.wait[0]) }}>
                {r.wait[1] - r.wait[0] > 3 && 'wartet'}
              </span>
            )}
            {r.bars.map(([a, b]) => (
              <span key={a} className={`rp-bar rp-bar--${r.tone}`} style={{ left: pct(a), width: pct(b - a) }} />
            ))}
            {mark && (
              <span className="rp-mark" style={{ left: pct(mark.at) }}>
                {i === 0 && <b>{mark.label}</b>}
              </span>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------- 3. Wann läuft das Skript? ---------- */

type Attr = 'ohne' | 'defer' | 'async';
type Net = 'schnell' | 'langsam';

interface Plan {
  read: Bar[];
  wait?: Bar;
  load: Bar;
  run: Bar;
  h1: number;
  /** Wie viel vom HTML ist geparst, wenn das Skript läuft? */
  parsed: 'kopf' | 'alles';
}

const PLANS: Record<Attr, Record<Net, Plan>> = {
  ohne: {
    schnell: { read: [[0, 2], [4, 8]], wait: [2, 4], load: [2, 3], run: [3, 4], h1: 6, parsed: 'kopf' },
    langsam: { read: [[0, 2], [8, 12]], wait: [2, 8], load: [2, 7], run: [7, 8], h1: 10, parsed: 'kopf' },
  },
  defer: {
    schnell: { read: [[0, 6]], load: [2, 3], run: [6, 7], h1: 4, parsed: 'alles' },
    langsam: { read: [[0, 6]], load: [2, 7], run: [7, 8], h1: 4, parsed: 'alles' },
  },
  async: {
    schnell: { read: [[0, 3], [4, 7]], wait: [3, 4], load: [2, 3], run: [3, 4], h1: 5, parsed: 'kopf' },
    langsam: { read: [[0, 6]], load: [2, 7], run: [7, 8], h1: 4, parsed: 'alles' },
  },
};

const scriptText = (attr: Attr, net: Net): string => {
  if (attr === 'ohne') return 'Der Parser wartet, bis app.js geladen und gelaufen ist. Das h1 kommt erst danach, egal wie schnell das Netz ist.';
  if (attr === 'defer') return 'app.js lädt nebenher und läuft nach dem Parsen. Es findet das h1 bei jedem Netz.';
  return net === 'schnell'
    ? 'app.js läuft, sobald es da ist. Diesmal war der Parser noch nicht beim h1.'
    : 'Diesmal kommt app.js spät, und das h1 ist schon da. Bei async entscheidet das Netz.';
};

const APP_JS = `const h1 = document.querySelector('h1');
console.log(h1);`;

export function RenderPathScriptDemo() {
  const [attr, setAttr] = useState<Attr>('ohne');
  const [net, setNet] = useState<Net>('schnell');
  const [found, setFound] = useState<boolean | null>(null);
  const plan = PLANS[attr][net];
  const html = `<head>
  <script src="app.js"${attr === 'ohne' ? '' : ` ${attr}`}></script>
  <title>Teeladen</title>
</head>
<body>
  <h1>Grüner Tee</h1>
</body>`;

  useEffect(() => {
    const until = plan.parsed === 'kopf' ? html.slice(0, html.indexOf('</script>') + '</script>'.length) : html;
    setFound(parseHtml(until).querySelector('h1') !== null);
  }, [html, plan.parsed]);

  const order = `${plan.wait ? 'Der Parser wartet zwischendurch.' : 'Der Parser liest ohne Pause.'} app.js läuft ${plan.run[0] < plan.h1 ? 'vor' : 'nach'} dem h1.`;
  return (
    <MiniPlayground
      title="Wann läuft das Skript?"
      task="app.js sucht das h1. Bei welcher Kombination findet es keins?"
      onReset={() => {
        setAttr('ohne');
        setNet('schnell');
      }}
      controls={
        <>
          <Segmented
            label="Attribut am script"
            value={attr}
            options={[
              { value: 'ohne', label: 'keins' },
              { value: 'defer', label: 'defer' },
              { value: 'async', label: 'async' },
            ]}
            onChange={setAttr}
          />
          <Segmented
            label="Netz"
            value={net}
            options={[
              { value: 'schnell', label: 'schnell' },
              { value: 'langsam', label: 'langsam' },
            ]}
            onChange={setNet}
          />
        </>
      }
      result={scriptText(attr, net)}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={html} />
              <MiniCode lang="text" code={APP_JS} label="app.js" />
            </>
          ),
        },
        {
          label: 'Wie gemessen?',
          content: (
            <p>
              Die Zeitleiste ist ein Modell. Das Skript läuft nicht wirklich: Die Demo baut mit <code>DOMParser</code> den DOM bis zu dieser
              Stelle und ruft darauf <code>querySelector(&apos;h1&apos;)</code> auf.
            </p>
          ),
        },
      ]}
    >
      <Timeline
        total={12}
        label={order}
        mark={{ at: plan.h1, label: 'h1' }}
        rows={[
          { label: 'Parser liest', tone: 'read', bars: plan.read, wait: plan.wait },
          { label: 'app.js lädt', tone: 'load', bars: [plan.load] },
          { label: 'app.js läuft', tone: 'run', bars: [plan.run] },
        ]}
      />
      <Facts
        items={[
          {
            label: <code>querySelector(&apos;h1&apos;)</code>,
            value: found === null ? '…' : found ? 'findet das h1' : 'null',
            tone: found === null ? undefined : found ? 'good' : 'bad',
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Lesen oder Malen: Was wartet? ---------- */

type Res = 'css' | 'print' | 'script' | 'img';
const RES: Record<Res, { option: string; file: string; read: Bar[]; wait?: Bar; paint: number; waits: [read: boolean, paint: boolean]; text: string }> = {
  css: {
    option: '<link href="app.css">',
    file: 'app.css',
    read: [[0, 5]],
    paint: 8,
    waits: [false, true],
    text: 'Der Parser liest weiter. Malen darf der Browser erst, wenn das CSS da ist.',
  },
  print: {
    option: '<link href="print.css" media="print">',
    file: 'print.css',
    read: [[0, 5]],
    paint: 5,
    waits: [false, false],
    text: 'media="print" passt am Bildschirm nicht. Der Browser wartet nicht auf die Datei.',
  },
  script: {
    option: '<script src="app.js"> im head',
    file: 'app.js',
    read: [[0, 1], [8, 12]],
    wait: [1, 8],
    paint: 12,
    waits: [true, true],
    text: 'Der Parser hält an. Vom body ist noch nichts gelesen, also gibt es auch nichts zu malen.',
  },
  img: {
    option: '<img src="tee.jpg">',
    file: 'tee.jpg',
    read: [[0, 5]],
    paint: 5,
    waits: [false, false],
    text: 'Der Browser malt schon ohne das Bild. Es erscheint, sobald es geladen ist.',
  },
};
const RES_OPTIONS = (Object.keys(RES) as Res[]).map((k) => ({ value: k, label: RES[k].option }));

export function RenderPathBlockDemo() {
  const [res, setRes] = useState<Res>('css');
  const r = RES[res];
  const yes = (v: boolean) => (v ? 'wartet' : 'wartet nicht');
  return (
    <MiniPlayground
      title="Wer wartet auf die Datei?"
      task="Wechsle die Zeile. Wartet das Lesen, das Malen oder nichts?"
      onReset={() => setRes('css')}
      controls={<Select label="Im HTML steht" value={res} options={RES_OPTIONS} onChange={setRes} />}
      result={r.text}
      details={[
        {
          label: 'Was ist vereinfacht?',
          content: (
            <p>
              Die Zeitleiste ist ein Modell und zeigt keine Zeiten. Sie nimmt an, dass der Browser erst nach dem Lesen malt. Echte Browser
              malen oft schon Teile früher.
            </p>
          ),
        },
      ]}
    >
      <Timeline
        total={14}
        label={`Lesen: ${yes(r.waits[0])}. Malen: ${yes(r.waits[1])}.`}
        rows={[
          { label: 'Parser liest', tone: 'read', bars: r.read, wait: r.wait },
          { label: `${r.file} lädt`, tone: 'load', bars: [[1, res === 'script' ? 7 : 8]] },
          ...(res === 'script' ? [{ label: 'app.js läuft', tone: 'run' as const, bars: [[7, 8] as Bar] }] : []),
          { label: 'Browser malt', tone: 'paint', bars: [[r.paint, 14]] },
        ]}
      />
      <Facts
        items={[
          { label: 'Lesen (Parser)', value: yes(r.waits[0]), tone: r.waits[0] ? 'bad' : 'good' },
          { label: 'Malen', value: yes(r.waits[1]), tone: r.waits[1] ? 'bad' : 'good' },
        ]}
      />
    </MiniPlayground>
  );
}
