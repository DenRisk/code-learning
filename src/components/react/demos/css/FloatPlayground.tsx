'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';

type FloatValue = 'none' | 'left' | 'right' | 'inline-start' | 'inline-end';
type ClearValue = 'none' | 'left' | 'right' | 'both';
type Fix = 'none' | 'overflow' | 'flow-root' | 'clearfix';
type TextLen = 'kurz' | 'lang';

const START = {
  float: 'left' as FloatValue,
  box2: false,
  clear: 'none' as ClearValue,
  fix: 'none' as Fix,
  shape: false,
  margin: 12,
  text: 'kurz' as TextLen,
};
type State = typeof START;

const FLOATS: { value: FloatValue; label: string }[] = [
  { value: 'none', label: 'none (Standard)' },
  { value: 'left', label: 'left' },
  { value: 'right', label: 'right' },
  { value: 'inline-start', label: 'inline-start' },
  { value: 'inline-end', label: 'inline-end' },
];

const CLEARS: { value: ClearValue; label: string }[] = [
  { value: 'none', label: 'none' },
  { value: 'left', label: 'left' },
  { value: 'right', label: 'right' },
  { value: 'both', label: 'both' },
];

const FIXES: { value: Fix; label: string }[] = [
  { value: 'none', label: 'keine' },
  { value: 'overflow', label: 'overflow: hidden' },
  { value: 'flow-root', label: 'display: flow-root' },
  { value: 'clearfix', label: 'Clearfix mit ::after' },
];

const TEXTS: { value: TextLen; label: string }[] = [
  { value: 'kurz', label: 'kurz' },
  { value: 'lang', label: 'lang' },
];

const SHORT_TEXT = 'Dieser Text ist kürzer als das Bild. Er fließt an ihm entlang.';
const LONG_TEXT = `${SHORT_TEXT} Neben dem Float werden die Zeilen kürzer. Sobald der Text tiefer reicht als der Float, nutzen die Zeilen wieder die volle Breite des Absatzes. Jetzt ist der Container höher als das Bild.`;

// Farben nur zur Darstellung. Sie stehen nicht im gezeigten Code.
const VISUAL_CSS = `.artikel{border-color:#5b4a63;background:#fff}
.artikel p{margin:0;line-height:1.5;font-size:15px;color:#1e1226}
.bild{background:#c8efdc;color:#1e1226;font:13px/1.2 ui-monospace,monospace;outline:1px dashed #5fb58c;outline-offset:-1px}
.box2{background:#bfe0ff;color:#1e1226;font:13px/1.2 ui-monospace,monospace}
.weiter{margin:0;padding:6px 8px;background:#fde7c8;font-size:15px;line-height:1.5;color:#1e1226}`;

/** Lage eines Floats relativ zur Oberkante des Containers (Margin Box) */
interface FloatBox {
  name: 'bild' | 'box2';
  side: 'left' | 'right';
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface Measured {
  floatImg: string;
  displayImg: string;
  shapeImg: string;
  floats: FloatBox[];
  containerH: number;
  /** Unterkante des Inhaltsbereichs des Containers, ab Oberkante Container */
  contentBottom: number;
  floatBottom: number | null;
  overhang: number | null;
  lines: {
    total: number;
    beside: number;
    pWidth: number;
    left: { count: number; startMin: number; startMax: number; edge: number } | null;
    right: { count: number; endMax: number; edge: number } | null;
  };
  next: { top: number; shift: number | null; wraps: boolean };
}

const round = (n: number) => Math.round(n * 10) / 10;
/** Im Dokument der Vorschau gilt Leserichtung links nach rechts */
const sideOf = (f: string): 'left' | 'right' | null =>
  f === 'left' || f === 'inline-start' ? 'left' : f === 'right' || f === 'inline-end' ? 'right' : null;

function buildCss(s: State) {
  const fix =
    s.fix === 'overflow'
      ? '\n  overflow: hidden;   /* erzeugt einen BFC */'
      : s.fix === 'flow-root'
        ? '\n  display: flow-root; /* erzeugt einen BFC */'
        : '';
  const clearfix =
    s.fix === 'clearfix'
      ? `\n/* klassischer Clearfix */
.artikel::after {
  content: "";
  display: block;
  clear: both;
}\n`
      : '';
  const shape = s.shape ? '\n  shape-outside: circle();\n  border-radius: 50%; /* nur Optik */' : '';
  const box2 = s.box2
    ? `\n.box2 {
  float: right;
  width: 48px;
  height: 136px;
}\n`
    : '';
  return `.artikel {
  border: 2px solid;
  padding: 8px;${fix}
}
${clearfix}
.bild {
  float: ${s.float};
  width: 96px;
  height: 96px;
  margin: ${s.margin}px;${shape}
}
${box2}
.weiter {
  clear: ${s.clear};
}`.replace(/\n{3,}/g, '\n\n');
}

/** float-Playground: ein gefloatetes span in einem Container mit Rahmen, danach ein weiterer Absatz. */
export default function FloatPlayground() {
  const [s, setS] = useState(START);
  const [m, setM] = useState<Measured | null>(null);
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS((p) => ({ ...p, [k]: v }));

  const css = buildCss(s);
  const text = s.text === 'kurz' ? SHORT_TEXT : LONG_TEXT;
  // Kein Leerraum zwischen den Elementen, damit keine zusätzlichen anonymen Zeilen entstehen
  const html = `<div class="artikel"><span class="bild">Bild</span>${s.box2 ? '<span class="box2">2</span>' : ''}<p>${text}</p></div><p class="weiter">Nächster Abschnitt. Er steht nach dem Container und hat die Klasse weiter.</p>`;
  const htmlShown = `<div class="artikel">
  <span class="bild">Bild</span>${s.box2 ? '\n  <span class="box2">2</span>' : ''}
  <p>${s.text === 'kurz' ? 'Kurzer Text …' : 'Langer Text …'}</p>
</div>
<p class="weiter">Nächster Abschnitt …</p>`;

  const clearValue = s.clear;
  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView!;
      const art = doc.querySelector<HTMLElement>('.artikel');
      const img = doc.querySelector<HTMLElement>('.bild');
      const box2 = doc.querySelector<HTMLElement>('.box2');
      const p = doc.querySelector<HTMLElement>('.artikel p');
      const next = doc.querySelector<HTMLElement>('.weiter');
      if (!art || !img || !p || !next) return;

      const ar = art.getBoundingClientRect();
      const acs = win.getComputedStyle(art);
      const contentBottom = ar.height - (parseFloat(acs.borderBottomWidth) || 0) - (parseFloat(acs.paddingBottom) || 0);

      // Alle Floats mit ihrer Margin Box, relativ zur Oberkante (und linken Kante) des Containers
      const floats: FloatBox[] = [];
      for (const [name, el] of [
        ['bild', img],
        ['box2', box2],
      ] as const) {
        if (!el) continue;
        const cs = win.getComputedStyle(el);
        const side = sideOf(cs.float);
        if (!side) continue;
        const r = el.getBoundingClientRect();
        floats.push({
          name,
          side,
          top: round(r.top - ar.top - (parseFloat(cs.marginTop) || 0)),
          bottom: round(r.bottom - ar.top + (parseFloat(cs.marginBottom) || 0)),
          left: round(r.left - ar.left - (parseFloat(cs.marginLeft) || 0)),
          right: round(r.right - ar.left + (parseFloat(cs.marginRight) || 0)),
        });
      }
      const floatBottom = floats.length ? Math.max(...floats.map((f) => f.bottom)) : null;

      // Zeilen des Absatzes: Range.getClientRects() liefert pro Zeile ein Rechteck für den Text
      const pr = p.getBoundingClientRect();
      const range = doc.createRange();
      range.selectNodeContents(p);
      const lines: { top: number; bottom: number; left: number; right: number }[] = [];
      for (const r of Array.from(range.getClientRects())) {
        if (r.width < 0.5) continue;
        const top = r.top - ar.top;
        const line = lines.find((l) => Math.abs(l.top - top) < 3);
        if (line) {
          line.left = Math.min(line.left, r.left - pr.left);
          line.right = Math.max(line.right, r.right - pr.left);
          line.bottom = Math.max(line.bottom, r.bottom - ar.top);
        } else {
          lines.push({ top, bottom: r.bottom - ar.top, left: r.left - pr.left, right: r.right - pr.left });
        }
      }
      const pLeft = pr.left - ar.left;
      const overlaps = (l: { top: number; bottom: number }, f: FloatBox) => l.top < f.bottom - 0.5 && l.bottom > f.top + 0.5;
      let beside = 0;
      const leftStarts: number[] = [];
      const leftEdges: number[] = [];
      const rightEnds: number[] = [];
      const rightEdges: number[] = [];
      for (const l of lines) {
        const fl = floats.filter((f) => overlaps(l, f));
        if (fl.length) beside++;
        const lf = fl.filter((f) => f.side === 'left');
        const rf = fl.filter((f) => f.side === 'right');
        if (lf.length) {
          leftStarts.push(l.left);
          leftEdges.push(Math.max(...lf.map((f) => f.right)) - pLeft);
        }
        if (rf.length) {
          rightEnds.push(l.right);
          rightEdges.push(Math.min(...rf.map((f) => f.left)) - pLeft);
        }
      }

      // Weiterer Absatz: Oberkante mit und (kurz) ohne clear
      const nextTop = round(next.getBoundingClientRect().top - ar.top);
      let shift: number | null = null;
      if (clearValue !== 'none') {
        next.style.clear = 'none';
        const hypo = next.getBoundingClientRect().top - ar.top;
        next.style.clear = '';
        shift = round(nextTop - hypo);
      }

      const imgCs = win.getComputedStyle(img);
      setM({
        floatImg: imgCs.float,
        displayImg: imgCs.display,
        shapeImg: imgCs.getPropertyValue('shape-outside') || 'none',
        floats,
        containerH: round(ar.height),
        contentBottom: round(contentBottom),
        floatBottom,
        overhang: floatBottom === null ? null : round(floatBottom - contentBottom),
        lines: {
          total: lines.length,
          beside,
          pWidth: round(pr.width),
          left: leftStarts.length
            ? {
                count: leftStarts.length,
                startMin: round(Math.min(...leftStarts)),
                startMax: round(Math.max(...leftStarts)),
                edge: round(Math.max(...leftEdges)),
              }
            : null,
          right: rightEnds.length
            ? { count: rightEnds.length, endMax: round(Math.max(...rightEnds)), edge: round(Math.min(...rightEdges)) }
            : null,
        },
        next: { top: nextTop, shift, wraps: floatBottom !== null && floatBottom > nextTop + 0.5 },
      });
    },
    [clearValue],
  );

  const computed: ComputedValue[] = m
    ? [
        { label: 'float / display von .bild', value: `${m.floatImg} / ${m.displayImg}`, hint: 'getComputedStyle(), .bild ist ein <span>' },
        { label: 'Höhe Container', value: `${m.containerH}px`, hint: 'Border Box von .artikel (getBoundingClientRect)' },
        {
          label: 'Unterkante Floats',
          value: m.floatBottom === null ? 'kein Float' : `${m.floatBottom}px`,
          hint: `Margin Box, ab Oberkante Container. Inhaltsbereich endet bei ${m.contentBottom}px`,
        },
        {
          label: 'Überstand nach unten',
          value: m.overhang === null ? '–' : m.overhang > 0.5 ? `${m.overhang}px` : '0px',
          hint: m.overhang === null ? 'kein Float' : m.overhang > 0.5 ? 'Float ragt aus dem Container' : 'Float liegt im Container',
        },
        {
          label: 'Zeilen neben einem Float',
          value: `${m.lines.beside} von ${m.lines.total}`,
          hint: 'Zeilen des Absatzes, gemessen mit Range.getClientRects()',
        },
        ...(m.lines.left
          ? [
              {
                label: 'Textbeginn neben linkem Float',
                value:
                  m.lines.left.startMin === m.lines.left.startMax ? `${m.lines.left.startMin}px` : `${m.lines.left.startMin}–${m.lines.left.startMax}px`,
                hint: `ab linker Kante des Absatzes. Margin Box des Floats endet bei ${m.lines.left.edge}px`,
              },
            ]
          : []),
        ...(m.lines.right
          ? [
              {
                label: 'Textende neben rechtem Float',
                value: `bis ${m.lines.right.endMax}px`,
                hint: `Margin Box des rechten Floats beginnt bei ${m.lines.right.edge}px`,
              },
            ]
          : []),
        { label: 'Breite der Absatz-Box', value: `${m.lines.pWidth}px`, hint: 'Die Box des <p> wird nicht schmaler' },
        { label: 'Oberkante .weiter', value: `${m.next.top}px`, hint: 'ab Oberkante Container' },
        {
          label: 'Verschiebung durch clear',
          value: m.next.shift === null ? '–' : `${m.next.shift}px`,
          hint: m.next.shift === null ? 'clear: none' : 'Oberkante mit clear minus Oberkante ohne clear',
        },
      ]
    : [];

  return (
    <Playground
      title="float, clear und der Container"
      task={
        <p>
          Im Container mit Rahmen stehen ein <code>&lt;span class=&quot;bild&quot;&gt;</code> und ein Absatz. Danach folgt der
          Absatz <code>.weiter</code> (orange). Lass das Bild floaten, ändere <code>clear</code> an <code>.weiter</code> und
          probiere die drei Wege, den Container um den Float zu schließen.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="float an .bild" value={s.float} options={FLOATS} onChange={set('float')} />
          <Slider label="margin an .bild" value={s.margin} min={0} max={32} unit="px" onChange={set('margin')} />
          <Toggle label="shape-outside: circle()" hint="wirkt nur auf Floats" checked={s.shape} onChange={set('shape')} />
          <Toggle label="Zweiter Float (.box2, float: right)" checked={s.box2} onChange={set('box2')} />
          <Segmented label="Text im Container" value={s.text} options={TEXTS} onChange={set('text')} />
          <Segmented label="clear an .weiter" value={s.clear} options={CLEARS} onChange={set('clear')} />
          <Select label="Container einschließen" value={s.fix} options={FIXES} onChange={set('fix')} />
        </>
      }
      preview={<LivePreview title="Vorschau: float und clear" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={240} onRender={onRender} />}
      computed={computed}
      result={<Explanation s={s} m={m} />}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: htmlShown, label: 'HTML (vereinfacht)' },
      ]}
      note="Alle Werte misst dein Browser live in der Vorschau. Die Vorschau ist von links nach rechts geschrieben, deshalb entspricht inline-start dort left. Farben dienen nur der Darstellung und stehen nicht im Code."
    />
  );
}

function Explanation({ s, m }: { s: State; m: Measured | null }): ReactNode {
  if (!m) return null;
  const parts: ReactNode[] = [];
  const imgFloats = m.floatImg !== 'none';
  const unsupported = s.float !== 'none' && !imgFloats;

  // 1. float und Blockifizierung
  if (unsupported) {
    parts.push(
      <p key="unsup">
        Dein Browser kennt <code>float: {s.float}</code> nicht und ignoriert die Deklaration. Laut MDN-Kompatibilitätsdaten
        verstehen Chrome und Edge den Wert ab Version 118, Firefox ab 55 und Safari ab 15.
      </p>,
    );
  }
  if (imgFloats) {
    parts.push(
      <p key="float">
        <code>.bild</code> ist ein <code>span</code> und damit eigentlich <code>inline</code>. Weil es gefloatet ist, rechnet der
        Browser <code>display</code> zu <code>{m.displayImg}</code> um (Blockifizierung). Deshalb wirken <code>width</code> und{' '}
        <code>height</code>. Der Float ist aus dem normalen Fluss genommen und an den{' '}
        {sideOf(m.floatImg) === 'left' ? 'linken' : 'rechten'} Rand geschoben.
        {(s.float === 'inline-start' || s.float === 'inline-end') && (
          <>
            {' '}
            <code>{s.float}</code> richtet sich nach der Leserichtung. Hier läuft der Text von links nach rechts, also wirkt es wie{' '}
            <code>{sideOf(s.float)}</code>. Bei <code>dir=&quot;rtl&quot;</code> wäre es die andere Seite.
          </>
        )}
      </p>,
    );
  } else if (!unsupported) {
    parts.push(
      <p key="nofloat">
        Ohne Float ist das <code>span</code> <code>{m.displayImg}</code>. <code>width</code> und <code>height</code> wirken nicht, es
        läuft als kurzes Wort in einer eigenen Zeile über dem Absatz mit.
      </p>,
    );
  }

  // 2. Zeilenboxen
  const L = m.lines;
  if (L.beside > 0) {
    const sideTexts: ReactNode[] = [];
    if (L.left) {
      const exact = Math.abs(L.left.startMin - L.left.edge) < 1.5 && Math.abs(L.left.startMax - L.left.edge) < 1.5;
      sideTexts.push(
        exact ? (
          <span key="l">
            Neben dem linken Float beginnt der Text bei {L.left.startMin}px, genau dort, wo die Margin Box des Floats endet.
            Ändere die Margin und sieh, wie der Text mitwandert.{' '}
          </span>
        ) : L.left.startMin < L.left.edge - 1 ? (
          <span key="l">
            Neben dem linken Float beginnen die Zeilen unterschiedlich weit innen ({L.left.startMin}–{L.left.startMax}px), teils
            vor der Kante der Margin Box bei {L.left.edge}px. Der Text folgt der Form aus <code>shape-outside</code>.{' '}
          </span>
        ) : (
          <span key="l">
            Neben dem linken Float beginnt der Text frühestens bei {L.left.startMin}px, die Margin Box des Floats endet bei{' '}
            {L.left.edge}px.{' '}
          </span>
        ),
      );
    }
    if (L.right) {
      sideTexts.push(
        <span key="r">
          Neben dem rechten Float endet der Text spätestens bei {L.right.endMax}px, die Margin Box des Floats beginnt bei{' '}
          {L.right.edge}px.{' '}
        </span>,
      );
    }
    parts.push(
      <p key="lines">
        {L.beside} von {L.total} Zeilen liegen neben einem Float. Ihre <strong>Zeilenboxen sind verkürzt</strong>. {sideTexts}Die
        Box des Absatzes bleibt dabei {L.pWidth}px breit und läuft hinter dem Float durch.
        {L.total > L.beside && ' Zeilen unterhalb des Floats nutzen wieder die volle Breite.'}
      </p>,
    );
  } else if (m.floats.length > 0) {
    parts.push(
      <p key="lines0">
        Keine Zeile des Absatzes liegt neben einem Float. Die Zeilen nutzen die volle Breite von {L.pWidth}px.
      </p>,
    );
  }

  // 3. shape-outside
  if (s.shape) {
    if (!imgFloats) {
      parts.push(
        <p key="shape0">
          <code>shape-outside</code> ist gesetzt, wirkt aber nicht: Die Eigenschaft gilt laut Spezifikation nur für Floats.
        </p>,
      );
    } else if (m.shapeImg === 'none') {
      parts.push(
        <p key="shape1">
          Dein Browser hat <code>shape-outside</code> verworfen. Der Text umfließt weiter die rechteckige Margin Box.
        </p>,
      );
    } else {
      parts.push(
        <p key="shape2">
          <code>shape-outside: circle()</code> ändert nur die Fläche, um die der Text fließt. Ohne Angabe ist die Bezugsbox die
          Margin Box, der Kreis berührt ihre Seiten. Gezeichnet wird der Float weiter als Rechteck, die runde Form kommt hier nur
          von <code>border-radius</code>.
        </p>,
      );
    }
  }

  // 4. Container
  if (m.floats.length > 0 && m.overhang !== null) {
    if (m.overhang > 0.5) {
      parts.push(
        <p key="cont">
          Der Container ist nur {m.containerH}px hoch. Der Float endet {m.overhang}px tiefer als sein Inhaltsbereich und ragt unten
          heraus. Grund: Für die automatische Höhe eines normalen Blocks zählen laut CSS 2.2 nur Kinder im normalen Fluss, Floats
          nicht. Das ist das Problem des <strong>kollabierenden Containers</strong>.
        </p>,
      );
    } else if (s.fix === 'none') {
      parts.push(
        <p key="cont">
          Kein Float ragt hier heraus, weil der Text im Container tiefer reicht. Der Container wird also durch den Text hoch
          genug, nicht durch die Floats.{s.text === 'lang' && ' Wähle kurzen Text, dann siehst du das Problem.'}
        </p>,
      );
    }
  }
  if (s.fix === 'overflow') {
    parts.push(
      <p key="fix">
        <code>overflow: hidden</code> macht den Container zur Wurzel eines neuen Block Formatting Context (BFC). Bei einer
        BFC-Wurzel zählen laut CSS 2.2 auch die Floats darin für die Höhe.
        {m.overhang !== null && m.overhang <= 0.5 && ' Der Container schließt die Floats jetzt ein.'} Nebenwirkung: Alles, was
        über den Rand ragt, wird abgeschnitten, auch Schatten und Fokusringe.
      </p>,
    );
  } else if (s.fix === 'flow-root') {
    parts.push(
      <p key="fix">
        <code>display: flow-root</code> macht den Container zur Wurzel eines neuen BFC. Die Floats zählen für seine Höhe
        {m.overhang !== null && m.overhang <= 0.5 ? ', er schließt sie ein' : ''}. Anders als <code>overflow</code> hat der Wert
        laut MDN keine Nebenwirkungen.
      </p>,
    );
  } else if (s.fix === 'clearfix') {
    parts.push(
      <p key="fix">
        Der Clearfix hängt mit <code>::after</code> ein leeres Pseudo-Element als letztes Kind an. Es ist ein Block mit{' '}
        <code>clear: both</code> und rutscht deshalb unter alle Floats im Container. Weil es im normalen Fluss steht, zählt es für
        die Höhe{m.overhang !== null && m.overhang <= 0.5 ? ': Der Container reicht jetzt bis unter die Floats' : ''}. Ein Hack aus der
        Zeit vor <code>flow-root</code>. Er erzeugt keinen BFC.
      </p>,
    );
  }

  // 5. clear an .weiter
  const relevantSides: ('left' | 'right')[] = s.clear === 'both' ? ['left', 'right'] : s.clear === 'none' ? [] : [s.clear];
  const bfcFix = s.fix === 'overflow' || s.fix === 'flow-root';
  if (s.clear === 'none') {
    if (m.next.wraps) {
      parts.push(
        <p key="next">
          <code>.weiter</code> beginnt bei {m.next.top}px, die Floats enden erst bei {m.floatBottom}px. Weil der Float aus dem
          Container ragt, fließt auch der Text von <code>.weiter</code> um ihn herum, und ihr Hintergrund läuft hinter ihm durch.
        </p>,
      );
    }
  } else if (m.next.shift !== null && m.next.shift > 0.5) {
    parts.push(
      <p key="next">
        <code>clear: {s.clear}</code> schiebt <code>.weiter</code> um {m.next.shift}px nach unten, bis unter die Margin Box der{' '}
        {s.clear === 'both' ? 'Floats' : s.clear === 'left' ? 'linken Floats' : 'rechten Floats'}. Diesen zusätzlichen Abstand nennt
        die Spezifikation <strong>Clearance</strong>.
        {m.overhang !== null &&
          m.overhang > 0.5 &&
          ' Der Container bleibt trotzdem niedrig: clear am nächsten Element repariert den Container nicht.'}
      </p>,
    );
  } else {
    let reason: ReactNode;
    if (m.floats.length === 0) reason = 'Es gibt keinen Float.';
    else if (bfcFix)
      reason = (
        <>
          Die Floats liegen im eigenen BFC des Containers. <code>clear</code> beachtet laut MDN nur frühere Floats im selben BFC.
        </>
      );
    else if (!m.floats.some((f) => relevantSides.includes(f.side)))
      reason = (
        <>
          Es gibt keinen {s.clear === 'left' ? 'linken' : 'rechten'} Float. <code>clear: {s.clear}</code> beachtet nur Floats auf
          dieser Seite.
        </>
      );
    else reason = <>.weiter liegt ohnehin schon unter den passenden Floats, Clearance ist nicht nötig.</>;
    parts.push(
      <p key="next">
        <code>clear: {s.clear}</code> verschiebt <code>.weiter</code> hier nicht. {reason}
        {m.next.wraps && ' Ein Float auf der anderen Seite ragt aber weiter in .weiter hinein.'}
      </p>,
    );
  }

  return <>{parts}</>;
}
