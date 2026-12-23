'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Drei kleine Demos zur Lektion „position: sticky“: Schwelle, Scroll-Container, Containing Block.
// Alle Messwerte kommen live aus der Vorschau.

// Nur zur Darstellung im iframe, steht nicht im gezeigten Code.
const VISUAL_CSS = `body{padding:8px}
.scroller{overflow-anchor:none;border:2px solid #5b4a63;border-radius:6px;padding:0 10px;background:#fff;font-size:15px}
.scroller:focus-visible{outline:3px solid #d6186f;outline-offset:2px}
.scroller p{margin:0 0 10px}
.vor{padding-top:8px;color:#5b4a63}
.sticky{background:#ffe08a;color:#1e1226;box-shadow:inset 0 -2px 0 #c99a00}
h3,.side{margin:0;padding:5px 8px;font-size:15px}
.sec{background:#eef6ff;padding:0 6px 4px;margin-bottom:10px}
.wrap{border:2px dashed #8a7695;padding:0 6px 4px;margin-bottom:10px}
.row{gap:10px;margin-bottom:10px}
.side{width:80px;flex:none}
.main{flex:1;min-width:0}`;

const SCROLLER_CSS = `.scroller {
  height: 160px;
  overflow-y: auto;
}`;

const A11Y = 'tabindex="0" role="region" aria-label="Scrollbereich"';
const paras = (n: number, text: string) => Array.from({ length: n }, (_, i) => `<p>${text} ${i + 1}</p>`).join('');
const scroller = (inner: string) => `<div class="scroller" ${A11Y}>${inner}</div>`;
const fmt = (n: number) => (Math.abs(n) < 0.05 ? '0' : n.toLocaleString('de-DE', { maximumFractionDigits: 1 }));

/** Zustand nur aus Messwerten: Verschiebung > 0 und Lage auf der Schwelle */
type State = 'normal' | 'stuck' | 'pushed';
const STATE_LABEL: Record<State, string> = { normal: 'normale Position', stuck: 'klebt', pushed: 'scrollt mit hinaus' };

interface Measured {
  maxScroll: number;
  /** Nächster Vorfahr mit overflow hidden, scroll oder auto */
  scName: string;
  /** Verschiebung gegenüber der normalen Position (position: static) */
  shift: number;
  state: State;
  /** Höhe des Containing Blocks (Content Box) und des Elements */
  cbHeight: number;
  elHeight: number;
  /** Wie weit das Element im Containing Block nach unten rutschen kann */
  room: number;
}

/** Misst im iframe. Die normale Position bekommt man, indem man kurz position: static setzt (kein Neuzeichnen dazwischen). */
function measure(doc: Document): Measured | null {
  const win = doc.defaultView;
  const box = doc.querySelector<HTMLElement>('.scroller');
  const el = doc.querySelector<HTMLElement>('.sticky');
  const cb = el?.parentElement;
  if (!win || !box || !el || !cb) return null;
  const px = (v: string) => parseFloat(v) || 0;
  const top = win.getComputedStyle(el).top;

  const rect = el.getBoundingClientRect();
  el.style.position = 'static';
  const normal = el.getBoundingClientRect();
  el.removeAttribute('style');

  let sc: HTMLElement = box;
  for (let p: HTMLElement | null = cb; p && p !== doc.body; p = p.parentElement) {
    const o = win.getComputedStyle(p);
    if ([o.overflowX, o.overflowY].some((v) => ['hidden', 'scroll', 'auto'].includes(v))) {
      sc = p;
      break;
    }
  }
  const scCs = win.getComputedStyle(sc);
  const threshold = sc.getBoundingClientRect().top + px(scCs.borderTopWidth) + px(top);
  const cbRect = cb.getBoundingClientRect();
  const cbCs = win.getComputedStyle(cb);
  const cbTop = cbRect.top + px(cbCs.borderTopWidth) + px(cbCs.paddingTop);
  const cbBottom = cbRect.bottom - px(cbCs.borderBottomWidth) - px(cbCs.paddingBottom);
  const shift = rect.top - normal.top;

  return {
    maxScroll: Math.max(0, box.scrollHeight - box.clientHeight),
    scName: `.${sc.classList[0]}`,
    shift,
    state: shift <= 0.5 ? 'normal' : Math.abs(rect.top - threshold) < 0.75 ? 'stuck' : 'pushed',
    cbHeight: cbBottom - cbTop,
    elHeight: normal.height,
    room: Math.max(0, cbBottom - normal.bottom),
  };
}

/** Verbindet Regler und Scrollbox: Beide zeigen immer dieselbe Position. */
function useScrollBox(start: number) {
  const [scroll, setScroll] = useState(start);
  const [m, setM] = useState<Measured | null>(null);
  const docRef = useRef<Document | null>(null);
  const scrollRef = useRef(start);
  const stop = useRef<(() => void) | null>(null);
  const boxRef = useRef<HTMLElement | null>(null);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    const box = doc.querySelector<HTMLElement>('.scroller');
    if (!box) return;
    // Nach neuem HTML steht die Box wieder oben: Position aus dem Regler übernehmen
    if (Math.abs(box.scrollTop - scrollRef.current) >= 1) box.scrollTop = scrollRef.current;
    if (boxRef.current !== box) {
      stop.current?.();
      // Scrollt jemand direkt in der Vorschau, folgt der Regler
      const fn = () => {
        scrollRef.current = Math.round(box.scrollTop);
        setScroll(scrollRef.current);
        setM(measure(doc));
      };
      box.addEventListener('scroll', fn, { passive: true });
      stop.current = () => box.removeEventListener('scroll', fn);
      boxRef.current = box;
    }
    setM(measure(doc));
  }, []);

  useEffect(() => () => stop.current?.(), []);

  const scrollTo = (v: number) => {
    setScroll(v);
    scrollRef.current = v;
    const doc = docRef.current;
    const box = doc?.querySelector<HTMLElement>('.scroller');
    if (doc && box) {
      box.scrollTop = v;
      setM(measure(doc));
    }
  };

  const max = m ? Math.max(1, Math.floor(m.maxScroll)) : 400;
  const slider = <Slider label="Scrollen" value={Math.min(scroll, max)} min={0} max={max} step={1} unit="px" onChange={scrollTo} />;
  return { m, onRender, slider, reset: () => scrollTo(start) };
}

/* ---------- 1. Schwelle und Ende ---------- */

type Top = 'auto' | '0' | '20px';
const TOPS = [
  { value: 'auto' as const, label: 'auto' },
  { value: '0' as const, label: '0' },
  { value: '20px' as const, label: '20px' },
];

const PHASE_HTML = scroller(
  `<p class="vor">Text vor dem Abschnitt</p><section class="sec"><h3 class="sticky">Kaffee</h3>${paras(5, 'Kaffee, Absatz')}</section><section class="sec"><h3 class="sticky">Tee</h3>${paras(8, 'Tee, Absatz')}</section>`,
);
const PHASE_SHOWN = `<div class="scroller" ${A11Y}>
  <p>…</p>
  <section>
    <h3 class="sticky">Kaffee</h3>
    <p>…</p>
  </section>
  <section>
    <h3 class="sticky">Tee</h3>
    <p>…</p>
  </section>
</div>`;

export function StickyPhasesDemo() {
  const [top, setTop] = useState<Top>('0');
  const { m, onRender, slider, reset } = useScrollBox(0);
  const css = `${SCROLLER_CSS}

.sticky {
  position: sticky;
  top: ${top};
}`;

  let result: ReactNode;
  if (top === 'auto') {
    result = (
      <>
        Bei <code>top: auto</code> gibt es keine Schwelle. „Kaffee“ scrollt wie normaler Text mit.
      </>
    );
  } else if (m?.state === 'stuck') {
    result = (
      <>
        „Kaffee“ klebt {top === '0' ? 'am oberen Rand' : '20px unter dem oberen Rand'}. Der Browser hat die Überschrift dafür um{' '}
        {fmt(m.shift)}px verschoben.
      </>
    );
  } else if (m?.state === 'pushed') {
    result = 'Der Abschnitt „Kaffee“ ist zu Ende. Seine Überschrift scrollt mit ihm hinaus.';
  } else {
    result = '„Kaffee“ hat die Schwelle noch nicht erreicht und steht an der normalen Stelle. Scroll weiter.';
  }

  return (
    <MiniPlayground
      title="Wann klebt die Überschrift?"
      task="Scroll langsam bis zum Ende. Stell danach top auf auto."
      onReset={() => {
        setTop('0');
        reset();
      }}
      controls={
        <>
          <Segmented label="top" value={top} options={TOPS} onChange={setTop} />
          {slider}
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'Zustand von „Kaffee“', value: STATE_LABEL[m.state] },
                  { label: 'Verschiebung', value: `${fmt(m.shift)} px` },
                  { label: 'Größte mögliche Verschiebung', value: `${fmt(m.room)} px` },
                ]}
              />
              <p>
                Die Verschiebung ist der Abstand zur normalen Position. Dafür setzt die Messung kurz <code>position: static</code>.
              </p>
            </>
          ) : null,
        },
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={PHASE_SHOWN} /> },
      ]}
    >
      <LivePreview title="Vorschau: zwei Abschnitte mit Sticky-Überschrift" html={PHASE_HTML} css={`${VISUAL_CSS}\n${css}`} minHeight={180} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. overflow an einem Vorfahren ---------- */

type WrapOv = 'visible' | 'hidden' | 'x-auto' | 'clip';
const WRAP_OPTIONS = [
  { value: 'visible' as const, label: 'overflow: visible (Standard)' },
  { value: 'hidden' as const, label: 'overflow: hidden' },
  { value: 'x-auto' as const, label: 'overflow-x: auto' },
  { value: 'clip' as const, label: 'overflow: clip' },
];
const WRAP_CSS: Record<WrapOv, string> = {
  visible: 'overflow: visible;',
  hidden: 'overflow: hidden;',
  'x-auto': 'overflow-x: auto;',
  clip: 'overflow: clip;',
};
const WRAP_RESULT: Record<WrapOv, ReactNode> = {
  visible: (
    <>
      Die Überschrift klebt an <code>.scroller</code>. Das ist die Box, die wirklich scrollt.
    </>
  ),
  hidden: (
    <>
      Bezug ist jetzt <code>.wrap</code>. Der scrollt nie, darum wandert die Überschrift mit.
    </>
  ),
  'x-auto': (
    <>
      Auch senkrecht gilt nun <code>auto</code>. Bezug ist wieder <code>.wrap</code>, und nichts bleibt oben.
    </>
  ),
  clip: (
    <>
      <code>clip</code> schneidet ab, macht <code>.wrap</code> aber nicht zum Scroll-Container. Kleben klappt wieder.
    </>
  ),
};

const WRAP_HTML = scroller(
  `<p class="vor">Text vor .wrap</p><div class="wrap"><h3 class="sticky">Überschrift</h3>${paras(8, 'Absatz')}</div>${paras(4, 'Text nach .wrap,')}`,
);
const WRAP_SHOWN = `<div class="scroller" ${A11Y}>
  <p>…</p>
  <div class="wrap">
    <h3 class="sticky">Überschrift</h3>
    <p>…</p>
  </div>
  <p>…</p>
</div>`;

export function StickyOverflowDemo() {
  const [ov, setOv] = useState<WrapOv>('visible');
  const { m, onRender, slider, reset } = useScrollBox(110);
  const css = `${SCROLLER_CSS}

.wrap {
  ${WRAP_CSS[ov]}
}

.sticky {
  position: sticky;
  top: 0;
}`;

  return (
    <MiniPlayground
      title="Was fängt sticky ab?"
      task="Ändere overflow am gestrichelten .wrap. Bleibt die Überschrift beim Scrollen oben?"
      onReset={() => {
        setOv('visible');
        reset();
      }}
      controls={
        <>
          <Select label=".wrap bekommt" value={ov} options={WRAP_OPTIONS} onChange={setOv} />
          {slider}
        </>
      }
      result={WRAP_RESULT[ov]}
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={WRAP_SHOWN} /> },
      ]}
    >
      <LivePreview title="Vorschau: Sticky-Überschrift in einem Wrapper" html={WRAP_HTML} css={`${VISUAL_CSS}\n${css}`} minHeight={180} onRender={onRender} />
      <Facts
        items={[
          { label: 'Nächster Scroll-Container', value: m ? <code>{m.scName}</code> : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Spielraum im Containing Block ---------- */

type Case = 'wrapper' | 'wrapper-fix' | 'stretch' | 'start';
const CASES = [
  { value: 'wrapper' as const, label: 'div nur um die Überschrift' },
  { value: 'wrapper-fix' as const, label: 'Lösung: sticky auf diesem div' },
  { value: 'stretch' as const, label: 'Flex-Zeile mit stretch' },
  { value: 'start' as const, label: 'Lösung: flex-start' },
];
const CASE_RESULT: Record<Case, ReactNode> = {
  wrapper: (
    <>
      Der <code>div</code> ist genau so hoch wie die Überschrift. Sie hat keinen Platz zum Wandern und klebt nicht.
    </>
  ),
  'wrapper-fix': (
    <>
      Jetzt klebt der <code>div</code> selbst. Sein Containing Block ist der ganze Abschnitt, und der ist hoch genug.
    </>
  ),
  stretch: (
    <>
      <code>stretch</code> macht die Leiste so hoch wie die ganze Zeile. Sie füllt ihren Containing Block und klebt nicht.
    </>
  ),
  start: (
    <>
      Mit <code>flex-start</code> ist die Leiste nur so hoch wie ihr Inhalt. Nun hat sie Platz zum Wandern.
    </>
  ),
};

function caseHtml(c: Case): { html: string; shown: string; cb: string } {
  const isFlex = c === 'stretch' || c === 'start';
  const [divCls, h3Cls] = c === 'wrapper' ? ['kopf', ' class="sticky"'] : ['kopf sticky', ''];
  const inner = isFlex
    ? `<div class="row"><div class="side sticky">Inhalt</div><div class="main">${paras(8, 'Absatz')}</div></div>`
    : `<section class="sec"><div class="${divCls}"><h3${h3Cls}>Überschrift</h3></div>${paras(8, 'Absatz')}</section>`;
  const shown = isFlex
    ? `  <div class="row">
    <div class="side sticky">Inhalt</div>
    <div class="main">…</div>
  </div>`
    : `  <section>
    <div class="${divCls}">
      <h3${h3Cls}>Überschrift</h3>
    </div>
    <p>…</p>
  </section>`;
  return {
    html: scroller(`<p class="vor">Text davor</p>${inner}${paras(5, 'Text danach,')}`),
    shown: `<div class="scroller" ${A11Y}>\n${shown}\n</div>`,
    cb: isFlex ? '.row' : c === 'wrapper' ? '.kopf' : '.sec',
  };
}

export function StickyRoomDemo() {
  const [c, setC] = useState<Case>('wrapper');
  const { m, onRender, slider, reset } = useScrollBox(20);
  const { html, shown, cb } = caseHtml(c);
  const css = `${SCROLLER_CSS}
${
  c === 'stretch' || c === 'start'
    ? `
.row {
  display: flex;
  align-items: ${c === 'start' ? 'flex-start' : 'stretch'};
}
`
    : ''
}
.sticky {
  position: sticky;
  top: 0;
}`;

  return (
    <MiniPlayground
      title="Ist Platz zum Wandern?"
      task="Scroll in jedem Fall. Blau gestrichelt ist der Containing Block der gelben Leiste."
      onReset={() => {
        setC('wrapper');
        reset();
      }}
      controls={
        <>
          <Select label="Fall" value={c} options={CASES} onChange={setC} />
          {slider}
        </>
      }
      result={CASE_RESULT[c]}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                { label: 'Höhe des Containing Blocks', value: `${fmt(m.cbHeight)} px` },
                { label: 'Höhe des Sticky-Elements', value: `${fmt(m.elHeight)} px` },
                { label: 'Zustand', value: STATE_LABEL[m.state] },
              ]}
            />
          ) : null,
        },
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={shown} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: Sticky-Element mit und ohne Spielraum"
        html={html}
        css={`${VISUAL_CSS}\n${cb}{outline:2px dashed #2f6fae}\n${css}`}
        minHeight={180}
        onRender={onRender}
      />
      <Facts items={[{ label: 'Spielraum (gemessen)', value: m ? `${fmt(m.room)} px` : '…', tone: m ? (m.room < 1 ? 'bad' : 'good') : undefined }]} />
    </MiniPlayground>
  );
}
