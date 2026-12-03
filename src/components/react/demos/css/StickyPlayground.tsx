'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';

type Example = 'abschnitt' | 'flex' | 'tabelle';
type Top = 'auto' | '0' | '20px';
type WrapOv = 'visible' | 'hidden' | 'x-auto' | 'clip';
type Parent = 'lang' | 'kurz' | 'wrapper';
type Align = 'stretch' | 'flex-start';

const START = {
  example: 'abschnitt' as Example,
  top: '0' as Top,
  wrapOv: 'visible' as WrapOv,
  parent: 'lang' as Parent,
  align: 'stretch' as Align,
};
type State = typeof START;

const EXAMPLES: { value: Example; label: string }[] = [
  { value: 'abschnitt', label: 'Abschnitt mit Überschrift' },
  { value: 'flex', label: 'Seitenleiste in einer Flex-Zeile' },
  { value: 'tabelle', label: 'Tabelle mit Kopfzeile' },
];

const WRAP_OV: { value: WrapOv; label: string }[] = [
  { value: 'visible', label: 'overflow: visible (Standard)' },
  { value: 'hidden', label: 'overflow: hidden' },
  { value: 'x-auto', label: 'overflow-x: auto' },
  { value: 'clip', label: 'overflow: clip' },
];

const WRAP_CSS: Record<WrapOv, string> = {
  visible: '',
  hidden: '  overflow: hidden;',
  'x-auto': '  overflow-x: auto;',
  clip: '  overflow: clip;',
};

// Nur zur Darstellung im iframe, steht nicht im gezeigten Code.
const VISUAL_CSS = `.scroller{border:2px solid #5b4a63;border-radius:6px;padding:0 12px;background:#fff}
.scroller:focus-visible{outline:3px solid #d6186f;outline-offset:2px}
.scroller p{margin:0 0 12px}
.intro{padding-top:10px;color:#5b4a63}
.wrap{border:2px dashed #8a7695;padding:0 8px 4px;margin-bottom:12px}
.lead{font-size:14px;color:#5b4a63;margin:4px 0 8px!important}
.sticky{margin:0;padding:6px 8px;background:#ffe08a;color:#1e1226;font-size:16px;box-shadow:inset 0 -2px 0 #c99a00}
.sec{background:#eef6ff;padding:0 6px 4px}
.sec p{padding:0 2px}
.row{gap:10px}
.side{width:96px;flex:none;font-size:14px}
.side ul{margin:6px 0 0;padding-left:18px}
.main{flex:1;min-width:0}
table{border-collapse:separate;border-spacing:0;width:100%;font-size:14px}
th,td{padding:4px 8px;text-align:left;border-bottom:1px solid #d9cfe0}`;

const SCROLLER_CSS = `.scroller {
  height: 260px;
  overflow-y: auto;
}`;

const para = (n: number, text: string) => Array.from({ length: n }, (_, i) => `<p>${text.replace('#', String(i + 1))}</p>`).join('');

/** HTML der Vorschau und die gekürzte Fassung für die Code-Ansicht */
function buildHtml(s: State): { html: string; shown: string } {
  const intro = '<p class="intro">Scroll in dieser Box. Die gelbe Leiste ist das Sticky-Element.</p>';
  const lead = '<p class="lead">Hier beginnt .wrap.</p>';
  const outro = para(6, 'Text nach dem Beispiel, Absatz #.');
  let inner: string;
  let shownInner: string;
  if (s.example === 'abschnitt') {
    const n = s.parent === 'kurz' ? 1 : 6;
    const ps = para(n, 'Absatz # im Abschnitt. Scroll weiter und beobachte die gelbe Überschrift.');
    const head = '<h3 class="sticky">Abschnitt: Kaffee</h3>';
    inner = `<section class="sec">${s.parent === 'wrapper' ? `<div class="head-wrap">${head}</div>` : head}${ps}</section>`;
    shownInner =
      s.parent === 'wrapper'
        ? '    <section class="sec">\n      <div class="head-wrap">\n        <h3 class="sticky">Abschnitt: Kaffee</h3>\n      </div>\n      <p>…</p>\n    </section>'
        : `    <section class="sec">\n      <h3 class="sticky">Abschnitt: Kaffee</h3>\n      <p>…</p>${s.parent === 'kurz' ? ' <!-- nur ein Absatz -->' : ''}\n    </section>`;
  } else if (s.example === 'flex') {
    inner = `<div class="row"><div class="sticky side"><strong>Inhalt</strong><ul><li>Start</li><li>Details</li><li>Ende</li></ul></div><div class="main">${para(
      8,
      'Absatz # im Hauptteil. Die Seitenleiste links soll beim Scrollen stehen bleiben.',
    )}</div></div>`;
    shownInner =
      '    <div class="row">\n      <div class="sticky side">…</div>\n      <div class="main">…</div>\n    </div>';
  } else {
    const rows = Array.from({ length: 14 }, (_, i) => `<tr><td>${['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez', 'Q1', 'Q2'][i]}</td><td>${(1200 + i * 137).toLocaleString('de-DE')} €</td></tr>`).join('');
    inner = `<table><thead><tr><th class="sticky">Monat</th><th class="sticky">Umsatz</th></tr></thead><tbody>${rows}</tbody></table>`;
    shownInner =
      '    <table>\n      <thead>\n        <tr><th class="sticky">Monat</th><th class="sticky">Umsatz</th></tr>\n      </thead>\n      <tbody>…</tbody>\n    </table>';
  }
  const a11y = 'tabindex="0" role="region" aria-label="Scrollbereich"';
  const html = `<div class="scroller" ${a11y}>${intro}<div class="wrap">${lead}${inner}</div>${outro}</div>`;
  const shown = `<div class="scroller" ${a11y}>\n  <p>…</p>\n  <div class="wrap">\n${shownInner}\n  </div>\n  <p>…</p>\n</div>`;
  return { html, shown };
}

function buildCss(s: State): string {
  const parts = [SCROLLER_CSS];
  const wrap = WRAP_CSS[s.wrapOv];
  if (wrap) parts.push(`.wrap {\n${wrap}\n}`);
  if (s.example === 'flex') parts.push(`.row {\n  display: flex;\n  align-items: ${s.align};${s.align === 'stretch' ? ' /* Standard */' : ''}\n}`);
  parts.push(`.sticky {\n  position: sticky;\n  top: ${s.top};${s.top === 'auto' ? ' /* Standard */' : ''}\n}`);
  return parts.join('\n');
}

const SCROLLABLE = ['hidden', 'scroll', 'auto', 'overlay'];

export type Cause = 'no-inset' | 'wrong-container' | 'no-room' | 'ok';
export type Phase = 'before' | 'stuck' | 'end' | 'none';

export interface StickyMeasured {
  scrollTop: number;
  maxScroll: number;
  position: string;
  top: string;
  /** Nächster Vorfahr mit Scroll-Mechanismus */
  scName: string;
  scOverflowY: string;
  scIsScroller: boolean;
  /** Oberkante des Sticky-Elements relativ zum Scrollport der .scroller-Box */
  elTop: number;
  /** Gemessene Verschiebung gegenüber der normalen Position (position: static) */
  shift: number;
  /** Gemessen: Oberkante liegt genau auf der Schwelle (Scrollport des nächsten Scroll-Containers + top) */
  atThreshold: boolean;
  /** Containing Block */
  cbName: string;
  /** Unterkante des Containing Blocks (Content Box) relativ zum Scrollport */
  cbBottom: number;
  /** Wie weit das Element im Containing Block nach unten rutschen kann */
  room: number;
  /** Verschiebung, die sich aus den Regeln ergibt */
  expected: number;
  cause: Cause;
  phase: Phase;
}

const fmt = (n: number) => (Math.abs(n) < 0.05 ? '0' : n.toLocaleString('de-DE', { maximumFractionDigits: 1 }));

const describe = (el: Element) => {
  const cls = el.classList[0];
  return cls ? `${el.tagName.toLowerCase()}.${cls}` : el.tagName.toLowerCase();
};

/** Misst im iframe. Die normale Position bekommt man, indem man kurz position: static setzt (kein Neuzeichnen dazwischen). */
function measure(doc: Document): StickyMeasured | null {
  const win = doc.defaultView;
  const scroller = doc.querySelector<HTMLElement>('.scroller');
  const el = doc.querySelector<HTMLElement>('.sticky');
  if (!win || !scroller || !el) return null;
  const px = (v: string) => parseFloat(v) || 0;
  const cs = win.getComputedStyle(el);

  const rect = el.getBoundingClientRect();
  el.style.position = 'static';
  const normal = el.getBoundingClientRect();
  el.removeAttribute('style');

  // Nächster Vorfahr mit overflow hidden/scroll/auto (MDN: „scrolling mechanism“)
  let sc: HTMLElement | null = null;
  for (let p = el.parentElement; p && p !== doc.body; p = p.parentElement) {
    const pcs = win.getComputedStyle(p);
    if (SCROLLABLE.includes(pcs.overflowX) || SCROLLABLE.includes(pcs.overflowY)) {
      sc = p;
      break;
    }
  }
  const scCs = sc ? win.getComputedStyle(sc) : null;
  const portTopOf = (e: HTMLElement) => e.getBoundingClientRect().top + px(win.getComputedStyle(e).borderTopWidth);
  const outerPort = portTopOf(scroller);
  // Ohne scrollenden Vorfahren wäre der Viewport (hier: das iframe) der Bezug
  const scPort = sc ? portTopOf(sc) : 0;

  // Containing Block: für Tabellenzellen die Tabelle, sonst das Eltern-Element (hier immer Block- oder Flex-Container)
  const cb = (el.matches('th, td') ? el.closest('table') : el.parentElement) as HTMLElement;
  const cbRect = cb.getBoundingClientRect();
  const cbCs = win.getComputedStyle(cb);
  const cbBottomAbs = cbRect.bottom - px(cbCs.borderBottomWidth) - px(cbCs.paddingBottom);

  const t = cs.top === 'auto' ? null : px(cs.top);
  // Laut CSS Position 3 zählt die Margin Box (hier sind die Margins 0)
  const room = cbBottomAbs - (normal.bottom + px(cs.marginBottom));
  const want = t === null ? 0 : scPort + t - (normal.top - px(cs.marginTop));
  const expected = Math.max(0, Math.min(want, room));

  let cause: Cause = 'ok';
  if (t === null) cause = 'no-inset';
  else if (sc !== scroller) cause = 'wrong-container';
  else if (room < 1) cause = 'no-room';

  let phase: Phase = 'none';
  if (t !== null) {
    if (want <= 0.5) phase = 'before';
    else if (want <= room + 0.5) phase = 'stuck';
    else phase = room > 0.5 ? 'end' : 'none';
  }

  return {
    scrollTop: scroller.scrollTop,
    maxScroll: Math.max(0, scroller.scrollHeight - scroller.clientHeight),
    position: cs.position,
    top: cs.top,
    scName: sc ? describe(sc) : 'keiner (Viewport)',
    scOverflowY: scCs ? scCs.overflowY : '–',
    scIsScroller: sc === scroller,
    elTop: rect.top - outerPort,
    shift: rect.top - normal.top,
    atThreshold: t !== null && Math.abs(rect.top - px(cs.marginTop) - (scPort + t)) < 0.75,
    cbName: describe(cb),
    cbBottom: cbBottomAbs - outerPort,
    room,
    expected,
    cause,
    phase,
  };
}

/** Playground „Warum klebt es nicht?“: position: sticky in einer scrollbaren Box. Der Browser misst live. */
export default function StickyPlayground() {
  const [s, setS] = useState<State>(START);
  const [scroll, setScroll] = useState(0);
  const [m, setM] = useState<StickyMeasured | null>(null);
  const docRef = useRef<Document | null>(null);
  const scrollRef = useRef(0);
  scrollRef.current = scroll;
  const listenerRef = useRef<{ el: HTMLElement; fn: () => void } | null>(null);

  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const { html, shown } = buildHtml(s);
  const css = buildCss(s);

  const update = useCallback(() => {
    const doc = docRef.current;
    if (doc) setM(measure(doc));
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      const scroller = doc.querySelector<HTMLElement>('.scroller');
      if (!scroller) return;
      // Nach neuem HTML steht die Box wieder oben: Position aus dem Regler übernehmen (ohne Animation)
      if (Math.abs(scroller.scrollTop - scrollRef.current) >= 1) scroller.scrollTop = scrollRef.current;
      if (listenerRef.current?.el !== scroller) {
        listenerRef.current?.el.removeEventListener('scroll', listenerRef.current.fn);
        // Scrollt jemand direkt in der Vorschau (Maus, Touch, Tastatur), folgt der Regler
        const fn = () => {
          const v = Math.round(scroller.scrollTop);
          scrollRef.current = v;
          setScroll(v);
          setM(measure(doc));
        };
        scroller.addEventListener('scroll', fn, { passive: true });
        listenerRef.current = { el: scroller, fn };
      }
      setM(measure(doc));
    },
    [],
  );

  useEffect(
    () => () => {
      listenerRef.current?.el.removeEventListener('scroll', listenerRef.current.fn);
    },
    [],
  );

  const onSlider = (v: number) => {
    setScroll(v);
    scrollRef.current = v;
    const scroller = docRef.current?.querySelector<HTMLElement>('.scroller');
    if (scroller) scroller.scrollTop = v;
    update();
  };

  const reset = () => {
    setS(START);
    onSlider(0);
  };

  const maxScroll = m ? Math.max(1, Math.floor(m.maxScroll)) : 400;
  const state = m ? measuredState(m) : 'normal';

  const computed: ComputedValue[] = m
    ? [
        { label: 'Scrollposition', value: `${fmt(m.scrollTop)} von ${fmt(m.maxScroll)} px`, hint: 'scrollTop der .scroller-Box' },
        { label: 'position / top', value: `${m.position} / ${m.top}`, hint: 'berechnet, getComputedStyle()' },
        {
          label: 'Nächster Scroll-Container',
          value: `${m.scName}`,
          hint: m.scOverflowY !== '–' ? `overflow-y: ${m.scOverflowY} (berechnet)` : 'kein Vorfahr mit hidden, scroll oder auto',
        },
        { label: 'Oberkante Sticky-Element', value: `${fmt(m.elTop)} px`, hint: 'relativ zur Oberkante des Scrollports von .scroller' },
        { label: 'Verschiebung', value: `${fmt(m.shift)} px`, hint: 'gemessene Position minus normale Position (position: static)' },
        { label: 'Zustand', value: STATE_LABEL[state], hint: 'verschoben und genau auf der Schwelle = klebt' },
        { label: `Containing Block (${m.cbName})`, value: `Unterkante bei ${fmt(m.cbBottom)} px`, hint: 'Content Box, relativ zum Scrollport' },
        { label: 'Spielraum im Containing Block', value: `${fmt(Math.max(0, m.room))} px`, hint: 'so weit kann das Element maximal mitwandern' },
      ]
    : [];

  return (
    <Playground
      title="Warum klebt es nicht?"
      task={
        <p>
          Scroll mit dem Regler oder direkt in der Vorschau. Die gelbe Leiste hat <code>position: sticky</code>. Schalte dann die typischen
          Fehlerquellen ein: <code>top: auto</code>, einen Vorfahren mit <code>overflow</code>, ein zu kurzes Eltern-Element und{' '}
          <code>align-items: stretch</code> in der Flex-Zeile. Unter der Vorschau steht, was dein Browser misst.
        </p>
      }
      onReset={reset}
      controls={
        <>
          <Select label="Beispiel" value={s.example} options={EXAMPLES} onChange={set('example')} />
          <Slider label="Scrollposition (scrollTop)" value={Math.min(scroll, maxScroll)} min={0} max={maxScroll} step={2} unit="px" onChange={onSlider} />
          <Segmented
            label="top"
            value={s.top}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '0', label: '0' },
              { value: '20px', label: '20px' },
            ]}
            onChange={set('top')}
          />
          <Select label="Vorfahr .wrap" value={s.wrapOv} options={WRAP_OV} onChange={set('wrapOv')} />
          {s.example === 'abschnitt' && (
            <Select
              label="Eltern-Element der Überschrift"
              value={s.parent}
              options={[
                { value: 'lang', label: 'langer Abschnitt' },
                { value: 'kurz', label: 'kurzer Abschnitt (ein Absatz)' },
                { value: 'wrapper', label: 'eigener div nur um die Überschrift' },
              ]}
              onChange={set('parent')}
            />
          )}
          {s.example === 'flex' && (
            <Segmented
              label="align-items der Flex-Zeile"
              value={s.align}
              options={[
                { value: 'stretch', label: 'stretch' },
                { value: 'flex-start', label: 'flex-start' },
              ]}
              onChange={set('align')}
            />
          )}
        </>
      }
      preview={<LivePreview title="Vorschau: position sticky in einer scrollbaren Box" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={200} onRender={onRender} />}
      computed={computed}
      result={m ? <Explain s={s} m={m} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shown },
      ]}
      note={
        <>
          Alle Werte misst dein Browser live in der Vorschau. Die normale Position bestimmt das Skript, indem es kurz{' '}
          <code>position: static</code> setzt und wieder entfernt. Die Erklärung rechnet nach den Regeln aus CSS Position 3 vor, wo das
          Element stehen müsste, und vergleicht das mit der Messung. Vereinfacht: Es wird nur die senkrechte Achse mit <code>top</code>{' '}
          betrachtet. Rahmen und Farben dienen nur der Darstellung. Der Regler setzt <code>scrollTop</code> direkt, ohne Animation.
        </>
      }
    />
  );
}

export type MeasuredState = 'normal' | 'stuck' | 'pushed';
const STATE_LABEL: Record<MeasuredState, string> = {
  normal: 'klebt nicht (normale Position)',
  stuck: 'klebt',
  pushed: 'verschoben, scrollt mit dem Containing Block hinaus',
};
/** Zustand nur aus Messwerten: Verschiebung > 0 und Lage auf der Schwelle */
export const measuredState = (m: StickyMeasured): MeasuredState => (m.shift <= 0.5 ? 'normal' : m.atThreshold ? 'stuck' : 'pushed');

/** Erklärt das Ergebnis. Ursache und Phase kommen aus den Regeln, der Zustand aus der Messung. */
export function Explain({ s, m }: { s: State; m: StickyMeasured }) {
  const parts: ReactNode[] = [];
  const state = measuredState(m);
  const agrees = Math.abs(m.shift - m.expected) < 1;

  if (m.cause === 'no-inset') {
    parts.push(
      <p key="c">
        <strong>Kein Schwellenwert:</strong> <code>top</code> ist <code>auto</code>. Laut MDN braucht ein Sticky-Element in der
        Scrollrichtung mindestens einen Inset-Wert ungleich <code>auto</code>. Sonst verhält es sich wie <code>position: relative</code>{' '}
        und scrollt einfach mit. Setz z.B. <code>top: 0</code>.
      </p>,
    );
  } else if (m.cause === 'wrong-container') {
    parts.push(
      <p key="c">
        <strong>Falscher Scroll-Container:</strong> Der nächste Vorfahr mit Scroll-Mechanismus ist <code>{m.scName}</code> (berechnet{' '}
        <code>overflow-y: {m.scOverflowY}</code>
        {s.wrapOv === 'x-auto' ? (
          <>
            , weil <code>overflow-x: auto</code> aus <code>visible</code> auf der anderen Achse <code>auto</code> macht
          </>
        ) : null}
        ). Laut MDN klebt das Element an diesem Vorfahren, auch wenn er gar nicht scrollt. <code>.wrap</code> ist so hoch wie sein
        Inhalt und scrollt nie, also bewegt sich das Element einfach mit. Abhilfe: <code>overflow</code> dort entfernen oder{' '}
        <code>overflow: clip</code> nehmen. <code>clip</code> schneidet ab, erzeugt aber keinen Scroll-Container.
      </p>,
    );
  } else if (m.cause === 'no-room') {
    const why =
      s.example === 'flex' ? (
        <>
          <code>align-items: stretch</code> (Standard in Flexbox) macht die Seitenleiste so hoch wie die ganze Zeile. Sie füllt ihren
          Containing Block <code>{m.cbName}</code> komplett aus. Mit <code>align-items: flex-start</code> (oder{' '}
          <code>align-self: flex-start</code> an der Leiste) wird sie nur so hoch wie ihr Inhalt.
        </>
      ) : (
        <>
          Das Eltern-Element <code>{m.cbName}</code> umschließt nur die Überschrift und ist genau so hoch wie sie. Setz{' '}
          <code>position: sticky</code> auf den Wrapper oder entferne ihn.
        </>
      );
    parts.push(
      <p key="c">
        <strong>Kein Spielraum:</strong> Ein Sticky-Element bleibt laut CSS Position 3 immer in seinem Containing Block. Hier ist der
        Spielraum {fmt(Math.max(0, m.room))}px. {why}
      </p>,
    );
  } else {
    parts.push(
      <p key="c">
        Alle Voraussetzungen stimmen: <code>top: {m.top}</code> ist gesetzt, der nächste Scroll-Container ist die scrollende Box{' '}
        <code>.scroller</code>
        {s.wrapOv === 'clip' ? (
          <>
            {' '}
            (<code>overflow: clip</code> an <code>.wrap</code> erzeugt keinen Scroll-Container)
          </>
        ) : null}
        , und das Element hat {fmt(m.room)}px Spielraum in <code>{m.cbName}</code>.
      </p>,
    );
  }

  // Phase an dieser Scrollposition
  if (m.cause === 'ok' || (m.cause === 'wrong-container' && m.phase !== 'before')) {
    if (m.phase === 'before') {
      parts.push(
        <p key="p">
          An dieser Scrollposition hat das Element die Schwelle noch nicht erreicht: Seine normale Oberkante liegt unterhalb von{' '}
          <code>top: {m.top}</code>. Es verhält sich wie <code>position: relative</code>. Scroll weiter.
        </p>,
      );
    } else if (m.phase === 'stuck') {
      parts.push(
        <p key="p">
          <strong>Es klebt.</strong> Ohne sticky stünde es {fmt(m.expected)}px weiter oben, außerhalb der Schwelle. Der Browser verschiebt
          es, damit es {m.top} unter dem oberen Rand {m.cause === 'ok' ? 'des Scrollports' : `von ${m.scName}`} bleibt. Noch{' '}
          {fmt(Math.max(0, m.room - m.expected))}px, dann ist sein Containing Block zu Ende.
        </p>,
      );
    } else if (m.phase === 'end') {
      parts.push(
        <p key="p">
          Das Element hat das Ende seines Containing Blocks <code>{m.cbName}</code> erreicht. Es ist um den ganzen Spielraum von{' '}
          {fmt(m.room)}px verschoben und scrollt jetzt mit seinem Eltern-Element aus dem Bild. Das ist gewollt: Eine Abschnittsüberschrift
          soll nicht über den nächsten Abschnitt ragen.
        </p>,
      );
    }
  }

  if (!agrees) {
    parts.push(
      <p key="diff">
        Achtung: Nach den Regeln müsste die Verschiebung {fmt(m.expected)}px sein, dein Browser misst {fmt(m.shift)}px. Dein Browser
        rechnet hier anders als dieses vereinfachte Modell.
      </p>,
    );
  }

  return (
    <div data-sticky-cause={m.cause} data-sticky-phase={m.phase} data-sticky-state={state} data-sticky-agrees={String(agrees)}>
      {parts}
    </div>
  );
}
