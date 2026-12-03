'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/flow.css';

type FloatValue = 'none' | 'left' | 'right';
type PositionValue = 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky';
type DisplayValue = 'block' | 'inline' | 'flow-root' | 'none';
type ContextValue = 'block' | 'flow-root' | 'overflow' | 'flex' | 'grid';

const START = {
  float: 'left' as FloatValue,
  position: 'static' as PositionValue,
  display: 'block' as DisplayValue,
  ctx: 'block' as ContextValue,
  textBfc: false,
  vertical: false,
};
type State = typeof START;

/** margin-block-start von A: zeigt, ob Margins durch den Container „durchfallen“ */
const A_MARGIN = 16;

// Nur zur Darstellung: Farben, Innenabstände und Umrisse. Sie stehen nicht im gezeigten Code.
// outline statt border, damit der Rahmen das Layout (und das Margin Collapsing) nicht verändert.
const VISUAL_CSS = `*,*::before,*::after{box-sizing:border-box}
.container{background:#f3eef5;outline:2px dashed #8c7799}
.a,.b,.target,.after{padding:8px 12px}
.a{background:#bfe0ff}
.b{background:#c8efdc}
.target{background:#f7b6cf;color:#1e1226;font-weight:700;outline:2px solid #c21366;outline-offset:-2px}
.after{margin-block-start:12px;background:#fde7c8}`;

/** Analyse nach den Regeln aus CSS 2.2, CSS Display 3, Flexbox und Grid */
function analyze(s: State) {
  const none = s.display === 'none';
  const flexOrGrid = s.ctx === 'flex' || s.ctx === 'grid';
  const abs = !none && (s.position === 'absolute' || s.position === 'fixed');
  const floated = !none && !abs && s.float !== 'none' && !flexOrGrid;
  const inFlow = !none && !abs && !floated;
  const ctxBfc = s.ctx === 'flow-root' || s.ctx === 'overflow';
  const blockified = !none && s.display === 'inline' && (abs || floated || flexOrGrid);
  const inlineLevel = inFlow && s.display === 'inline' && !flexOrGrid;
  return { none, flexOrGrid, abs, floated, inFlow, ctxBfc, blockified, inlineLevel };
}

function buildCss(s: State): string {
  const ctx =
    s.ctx === 'block'
      ? '  display: block; /* kein eigener BFC */'
      : s.ctx === 'flow-root'
        ? '  display: flow-root;'
        : s.ctx === 'overflow'
          ? '  overflow: auto;'
          : s.ctx === 'flex'
            ? '  display: flex;\n  flex-direction: column;'
            : '  display: grid;';
  const t: string[] = [`  display: ${s.display};`];
  if (s.float !== 'none') t.push(`  float: ${s.float};`);
  if (s.position !== 'static') t.push(`  position: ${s.position};`);
  // Verschiebung zurück zum Block- und Inline-Anfang: Dorthin kann nichts scrollen, auch nicht bei overflow: auto
  if (s.position === 'relative') t.push('  inset-block-start: -12px;', '  inset-inline-start: -12px;');
  if (s.position === 'sticky') t.push('  top: 0;');
  if (s.position === 'absolute' || s.position === 'fixed') t.push('  top: 8px;', '  right: 8px;');
  t.push('  inline-size: 40%;', '  block-size: 140px;');
  if (s.float === 'left') t.push('  margin-inline-end: 12px;');
  if (s.float === 'right') t.push('  margin-inline-start: 12px;');
  const text = s.textBfc ? '  margin: 0;\n  display: flow-root;' : '  margin: 0;';
  const stage = s.vertical ? '.stage {\n  writing-mode: vertical-rl;\n  inline-size: 320px; /* hier: die Höhe */\n}\n' : '';
  return `${stage}.container {\n${ctx}\n}\n.a {\n  margin-block-start: ${A_MARGIN}px;\n}\n.target {\n${t.join('\n')}\n}\n.text {\n${text}\n}`;
}

const HTML = `<div class="stage">
  <div class="container">
    <div class="a">A</div>
    <div class="target">Ziel</div>
    <div class="b">B</div>
    <p class="text">Ein Absatz mit Text. Er fließt um Floats herum.</p>
  </div>
  <div class="after">Nach dem Container</div>
</div>`;

interface Measured {
  display: string;
  float: string;
  position: string;
  /** So weit rückt B in Blockrichtung zurück, wenn das Ziel keine Box hat */
  delta: number;
  /** Abstand Block-Anfang Container bis Block-Anfang A */
  marginGap: number;
  containerSize: number;
  /** Nur bei Float: */
  contains?: boolean;
  containerEnd?: number;
  contentEnd?: number;
  floatEnd?: number;
  textOverlap?: boolean;
  textBeside?: boolean;
  /** Box des Absatzes überlappt den Float */
  boxOverlap?: boolean;
  /** Box von B überlappt den Float */
  bBoxOverlap?: boolean;
  /** Absatz liegt (in Blockrichtung) neben dem Float */
  pBeside?: boolean;
  afterOverlap?: boolean;
}

const round = (v: number) => Math.round(v * 10) / 10;
const px = (v: number) => `${round(v)}px`.replace('-', '−');

function overlaps(a: DOMRect, b: DOMRect) {
  return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
}

function measure(doc: Document): Measured | null {
  const win = doc.defaultView;
  const q = (sel: string) => doc.querySelector<HTMLElement>(sel);
  const stage = q('.stage');
  const cont = q('.container');
  const a = q('.a');
  const t = q('.target');
  const b = q('.b');
  const p = q('.text');
  const after = q('.after');
  if (!win || !stage || !cont || !a || !t || !b || !p || !after) return null;
  const vertical = win.getComputedStyle(stage).writingMode.startsWith('vertical');
  // Logische Koordinaten: Blockrichtung oben→unten bzw. (vertical-rl) rechts→links
  const bStart = (r: DOMRect) => (vertical ? -r.right : r.top);
  const bEnd = (r: DOMRect) => (vertical ? -r.left : r.bottom);

  const cs = win.getComputedStyle(t);
  const m: Measured = {
    display: cs.display,
    float: cs.float,
    position: cs.position,
    delta: 0,
    marginGap: bStart(a.getBoundingClientRect()) - bStart(cont.getBoundingClientRect()),
    containerSize: bEnd(cont.getBoundingClientRect()) - bStart(cont.getBoundingClientRect()),
  };

  // Vergleich: Wo stünde B, wenn das Ziel keine Box hätte? Gemessen ab dem Block-Anfang der Stage,
  // denn in vertical-rl ist die Stage nur so breit wie ihr Inhalt und schrumpft mit.
  const fromStage = () => bStart(b.getBoundingClientRect()) - bStart(stage.getBoundingClientRect());
  const bWith = fromStage();
  t.style.display = 'none';
  const bWithout = fromStage();
  t.style.removeProperty('display');
  m.delta = bWith - bWithout;

  if (cs.float !== 'none' && cs.position !== 'absolute' && cs.position !== 'fixed' && cs.display !== 'none') {
    // Bei position: relative ist der Float nur optisch verschoben. Text weicht der ursprünglichen Stelle aus.
    let r = t.getBoundingClientRect();
    if (cs.position === 'relative') {
      // inset-* sind logisch. getComputedStyle liefert die physischen Werte (left/right, top/bottom).
      const dx = cs.left !== 'auto' ? parseFloat(cs.left) || 0 : -(parseFloat(cs.right) || 0);
      const dy = cs.top !== 'auto' ? parseFloat(cs.top) || 0 : -(parseFloat(cs.bottom) || 0);
      r = new DOMRect(r.left - dx, r.top - dy, r.width, r.height);
    }
    const range = doc.createRange();
    const textRects: DOMRect[] = [];
    for (const el of [b, p]) {
      range.selectNodeContents(el);
      textRects.push(...Array.from(range.getClientRects()));
    }
    const fStart = bStart(r);
    const fEnd = bEnd(r);
    const pr = p.getBoundingClientRect();
    m.floatEnd = fEnd;
    m.containerEnd = bEnd(cont.getBoundingClientRect());
    m.contentEnd = bEnd(pr);
    m.contains = m.containerEnd >= fEnd - 0.5;
    m.textOverlap = textRects.some((tr) => overlaps(tr, r));
    m.textBeside = textRects.some((tr) => bStart(tr) < fEnd - 0.5 && bEnd(tr) > fStart + 0.5);
    m.boxOverlap = overlaps(pr, r);
    m.pBeside = bStart(pr) < fEnd - 0.5 && bEnd(pr) > fStart + 0.5;
    m.bBoxOverlap = overlaps(b.getBoundingClientRect(), r);
    m.afterOverlap = overlaps(after.getBoundingClientRect(), r);
  }
  return m;
}

/** Prüft, ob Messung und Erklärung zusammenpassen. Liefert die Abweichungen. */
function check(s: State, m: Measured): string[] {
  const x = analyze(s);
  const out: string[] = [];
  if (m.delta > 0.5 !== x.inFlow) out.push(`Platz im Fluss: gemessen ${px(m.delta)}`);
  const expectedGap = s.ctx === 'block' ? 0 : A_MARGIN;
  if (Math.abs(m.marginGap - expectedGap) > 0.6) out.push(`Abstand zu A: gemessen ${px(m.marginGap)}, erwartet ${expectedGap}px`);
  if (x.blockified && m.display !== 'block') out.push(`display: gemessen ${m.display}, erwartet block`);
  if (x.inlineLevel && m.display !== 'inline') out.push(`display: gemessen ${m.display}, erwartet inline`);
  if (x.floated) {
    if (m.contains === undefined) out.push('Float wurde nicht gemessen');
    else {
      if (m.textOverlap) out.push('Text überlappt den Float');
      if (x.ctxBfc && !m.contains) out.push('BFC schließt den Float nicht ein');
      if (!x.ctxBfc && Math.abs((m.containerEnd ?? 0) - (m.contentEnd ?? 0)) > 0.6) out.push('Container-Höhe richtet sich nicht nur nach dem Inhalt im Fluss');
      if (m.pBeside && !s.textBfc && !m.boxOverlap) out.push('Box liegt nicht unter dem Float');
      if (s.textBfc && m.boxOverlap) out.push('Box mit BFC überlappt den Float');
      if (!m.bBoxOverlap) out.push('Box von B liegt nicht unter dem Float');
      if (m.afterOverlap !== !m.contains) out.push('Element nach dem Container: Überlappung passt nicht');
    }
  } else if (m.contains !== undefined && x.flexOrGrid === false && !x.none) {
    out.push('Ziel wurde als Float gemessen, ist laut Regel aber keiner');
  }
  return out;
}

function Explain({ s, m }: { s: State; m: Measured | null }) {
  const x = analyze(s);
  const side = s.vertical ? (s.float === 'left' ? 'oberen' : 'unteren') : s.float === 'left' ? 'linken' : 'rechten';
  const itemName = s.ctx === 'flex' ? 'Flex' : 'Grid';
  const parts: ReactNode[] = [];

  // 1. Das Ziel
  if (x.none) {
    parts.push(
      <p key="t">
        <strong>Keine Box.</strong> <code>display: none</code> erzeugt gar keine Box. <code>float</code> und <code>position</code> gelten
        dann laut CSS 2.2 (§9.7) nicht. B rückt nach oben, als gäbe es das Ziel nicht.
      </p>,
    );
  } else if (x.abs) {
    parts.push(
      <p key="t">
        <strong>Außerhalb des Flusses: absolut positioniert.</strong> Mit <code>position: {s.position}</code> nimmt der Browser das Ziel
        aus dem normalen Fluss. Laut CSS 2.2 hat es keinen Einfluss auf spätere Geschwister: B steht dort, wo es ohne Ziel stünde
        {m ? <> (gemessen: {px(m.delta)})</> : null}. Das Ziel liegt über dem Inhalt.{' '}
        {s.position === 'absolute' ? (
          <>
            Kein Vorfahre ist positioniert, deshalb beziehen sich <code>top</code> und <code>right</code> auf den initialen Containing
            Block.
          </>
        ) : (
          <>
            <code>top</code> und <code>right</code> beziehen sich auf den Viewport, hier den des iframes.
          </>
        )}{' '}
        Für seinen eigenen Inhalt erzeugt es einen neuen BFC.
      </p>,
    );
    if (s.float !== 'none')
      parts.push(
        <p key="tf" className="fp-sub">
          <code>float: {s.float}</code> wirkt nicht: Laut CSS 2.2 (§9.7) wird der berechnete Wert von <code>float</code> bei{' '}
          <code>absolute</code> und <code>fixed</code> zu <code>none</code>.
          {m && <> Dein Browser meldet <code>float: {m.float}</code>.</>}
        </p>,
      );
  } else if (x.floated) {
    parts.push(
      <p key="t">
        <strong>Außerhalb des Flusses: gefloatet.</strong> Der Float wird erst im Fluss platziert und dann an den {side} Rand geschoben.
        Die <em>Box</em> von B beginnt trotzdem dort, wo sie auch ohne Ziel beginnen würde{m ? <> (gemessen: {px(m.delta)})</> : null}.
        Nur die <em>Zeilen</em> in B und im Absatz werden kürzer: Der Text weicht dem Float aus.
        {s.vertical && (
          <>
            {' '}
            In <code>vertical-rl</code> bedeutet <code>{s.float}</code> laut CSS Writing Modes „line-{s.float}“, also{' '}
            {s.float === 'left' ? 'oben' : 'unten'}.
          </>
        )}
      </p>,
    );
    if (s.position === 'relative')
      parts.push(
        <p key="tr" className="fp-sub">
          <code>position: relative</code> verschiebt den Float nur optisch. Der Text weicht weiter der ursprünglichen Stelle aus.
        </p>,
      );
    if (s.position === 'sticky')
      parts.push(
        <p key="ts" className="fp-sub">
          <code>position: sticky</code> ändert hier nichts, weil nichts scrollt.
        </p>,
      );
  } else {
    // Im Fluss
    const lead = (
      <>
        <strong>Im Fluss.</strong> Das Ziel nimmt Platz ein: Ohne Ziel stünde B {m ? px(m.delta) : 'ein Stück'} weiter{' '}
        {s.vertical ? 'rechts' : 'oben'}.{' '}
      </>
    );
    if (x.flexOrGrid) {
      parts.push(
        <p key="t">
          {lead}Als Kind eines {itemName}-Containers ist es ein {itemName}-Item.
          {s.display === 'inline' && (
            <>
              {' '}
              Kinder eines {itemName}-Containers werden blockifiziert: Aus <code>inline</code> wird <code>block</code>.
            </>
          )}
        </p>,
      );
      if (s.float !== 'none')
        parts.push(
          <p key="tf" className="fp-sub">
            <code>float: {s.float}</code> wirkt auf {itemName}-Items nicht und nimmt sie laut Spezifikation nicht aus dem Fluss.
            {m && (
              <>
                {' '}
                Dein Browser meldet trotzdem <code>float: {m.float}</code>: Der Wert ist gesetzt, er hat nur keine Wirkung.
              </>
            )}
          </p>,
        );
    } else if (x.inlineLevel) {
      parts.push(
        <p key="t">
          {lead}Es ist eine <strong>Inline-Box</strong> (inline-level). Weil A und B Blöcke sind, packt der Browser das Ziel in eine{' '}
          <strong>anonyme Block-Box</strong> (CSS 2.2, §9.2.1.1). <code>inline-size</code> und <code>block-size</code> gelten für
          nicht ersetzte Inline-Boxen nicht, deshalb ist es nur so groß wie sein Text.
        </p>,
      );
    } else {
      parts.push(
        <p key="t">
          {lead}Es ist eine <strong>Block-Box</strong> (block-level) und stapelt sich in Blockrichtung zwischen A und B.
          {s.display === 'flow-root' && (
            <>
              {' '}
              Mit <code>flow-root</code> ist es außerdem Wurzel eines neuen BFC für seinen eigenen Inhalt. Von außen sieht es aus wie{' '}
              <code>block</code>, weil im Ziel nur Text steht.
            </>
          )}
        </p>,
      );
    }
    if (s.position === 'relative')
      parts.push(
        <p key="tr" className="fp-sub">
          <code>position: relative</code> verschiebt das Ziel nur optisch, je 12px zurück in Block- und Inlinerichtung. Sein Platz im
          Fluss bleibt reserviert, B rückt nicht nach.
        </p>,
      );
    if (s.position === 'sticky')
      parts.push(
        <p key="ts" className="fp-sub">
          <code>position: sticky</code> bleibt im Fluss wie <code>relative</code>. Kleben würde das Ziel erst, wenn sein Scroll-Container
          scrollt. Hier scrollt nichts, also bleibt es an seiner normalen Stelle.
        </p>,
      );
  }

  // 2. Der Container
  const gapText = m ? px(m.marginGap) : '';
  if (s.ctx === 'block') {
    parts.push(
      <p key="c">
        <strong>Container:</strong> ein normaler Block ohne eigenen BFC. Seine Kinder nehmen am BFC eines Vorfahren teil. Die{' '}
        <code>margin-block-start</code> von A fällt deshalb mit der des Containers zusammen und ragt heraus (Abstand Rand bis A:{' '}
        {gapText}).
        {x.floated && m?.contains === false && (
          <>
            {' '}
            Seine Höhe richtet sich nur nach dem Inhalt im Fluss. Der Float ragt unten heraus
            {m.afterOverlap ? ' und verdrängt den Text des nächsten Elements' : ''}.
          </>
        )}
        {x.floated && m?.contains === true && (
          <> Der Float endet innerhalb des Inhalts im Fluss. Dass der Container ihn nicht einschließt, fällt hier nicht auf.</>
        )}
      </p>,
    );
  } else if (x.ctxBfc) {
    parts.push(
      <p key="c">
        <strong>Container:</strong> {s.ctx === 'flow-root' ? <code>display: flow-root</code> : <code>overflow: auto</code>} erzeugt
        einen <strong>neuen BFC</strong>. Folgen:{' '}
        {x.floated ? <>Der Float bleibt drin, die Höhe des Containers schließt ihn ein. </> : <>Floats darin würden eingeschlossen. </>}
        Die Margin von A fällt nicht mehr mit der des Containers zusammen (Abstand Rand bis A: {gapText}). Und Floats von außen
        würden nicht hineinragen.
        {s.ctx === 'overflow' && (
          <>
            {' '}
            Nebenwirkung: <code>overflow: auto</code> macht den Container zum Scroll-Container. Ragt Inhalt heraus, bekommt er
            Scrollbalken.
          </>
        )}
      </p>,
    );
  } else {
    parts.push(
      <p key="c">
        <strong>Container:</strong> erzeugt einen <strong>{itemName} Formatting Context</strong>. Die Kinder im Fluss sind{' '}
        {itemName}-Items: blockifiziert, nicht gefloatet, und ihre Margins fallen nicht zusammen (Abstand Rand bis A: {gapText}). Jedes
        Item ist selbst Wurzel eines BFC für seinen Inhalt, solange es nicht selbst Flex-, Grid- oder Tabellen-Container ist.
      </p>,
    );
  }

  // 3. Absatz mit eigenem BFC
  if (s.textBfc) {
    parts.push(
      <p key="p">
        <strong>Absatz mit <code>flow-root</code>:</strong>{' '}
        {x.floated && m?.pBeside ? (
          <>
            Seine Border-Box darf laut CSS 2.2 (§9.4.1) die Margin-Box des Floats nicht überlappen. Die ganze Box wird schmaler und
            steht neben dem Float. B dagegen hat keinen eigenen BFC: Seine Box liegt unter dem Float, nur der Text weicht aus.
          </>
        ) : x.floated ? (
          <>Der Absatz steht nicht neben dem Float. Sein eigener BFC zeigt hier keine Wirkung.</>
        ) : (
          <>Ohne Float daneben zeigt der eigene BFC keine sichtbare Wirkung.</>
        )}
      </p>,
    );
  } else if (x.floated && m?.pBeside) {
    parts.push(
      <p key="p" className="fp-sub">
        Die Boxen von B und vom Absatz beginnen am Rand des Containers und liegen unter dem Float. Probier „Absatz: eigener BFC“:
        Dann wird die ganze Box schmaler.
      </p>,
    );
  }

  // 4. Schreibrichtung
  if (s.vertical)
    parts.push(
      <p key="w" className="fp-sub">
        <code>writing-mode: vertical-rl</code>: Die Blockrichtung läuft von rechts nach links, Zeilen laufen von oben nach unten. Blöcke
        stapeln sich deshalb nebeneinander. Alle Messwerte sind in Blockrichtung gemessen. Die Stage hat eine andere Schreibrichtung als{' '}
        <code>body</code> und ist laut CSS Writing Modes deshalb selbst Wurzel eines BFC. Der Container erbt die Schreibrichtung und ist
        davon nicht betroffen.
      </p>,
    );

  const issues = m ? check(s, m) : [];
  return (
    <>
      {parts}
      {issues.length > 0 && (
        <p className="fp-warn" data-fp-mismatch="true">
          Achtung: Messung und Erklärung passen nicht zusammen ({issues.join('; ')}). Die Vorschau ist eventuell noch nicht fertig
          gerendert.
        </p>
      )}
    </>
  );
}

/** Normal-Flow-Playground: Was nimmt ein Element aus dem Fluss, und was bewirkt ein neuer BFC? */
export default function FlowPlayground() {
  const [s, setS] = useState(START);
  const [m, setM] = useState<Measured | null>(null);
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS((p) => ({ ...p, [k]: v }));

  const css = buildCss(s);
  const x = analyze(s);

  const onRender = useCallback((doc: Document) => setM(measure(doc)), []);

  const blockWord = s.vertical ? 'Breite' : 'Höhe';
  const computed: ComputedValue[] = m
    ? [
        { label: 'Ziel: display · float · position', value: `${m.display} · ${m.float} · ${m.position}`, hint: 'getComputedStyle()' },
        {
          label: 'Platz im Fluss',
          value: px(m.delta),
          hint: `so weit rückt B ${s.vertical ? 'nach rechts' : 'nach oben'}, wenn das Ziel keine Box hat`,
        },
        {
          label: `Container: ${blockWord} (block-size)`,
          value: px(m.containerSize),
          hint: !x.floated || m.contains === undefined ? 'kein Float im Container' : m.contains ? 'schließt den Float ein' : 'endet vor dem Float',
        },
        {
          label: 'Rand des Containers bis A',
          value: px(m.marginGap),
          hint: m.marginGap < 0.5 ? 'Margin von A ragt heraus' : 'Margin von A bleibt im Container',
        },
        ...(x.floated && m.textOverlap !== undefined
          ? [
              {
                label: 'Text neben dem Float',
                value: m.textBeside ? (m.textOverlap ? 'überlappt' : 'weicht aus') : 'keiner',
                hint: m.textBeside ? 'Zeilen werden kürzer' : 'kein Text auf Höhe des Floats',
              },
              {
                label: 'Box des Absatzes',
                value: m.boxOverlap ? 'unter dem Float' : 'neben dem Float',
                hint: m.boxOverlap ? 'Box ignoriert den Float, nur die Zeilen weichen aus' : 'die ganze Box weicht aus',
              },
            ]
          : []),
      ]
    : [];

  return (
    <Playground
      title="Was nimmt das Element aus dem Fluss?"
      task={
        <p>
          Das pinke Ziel steht zwischen A und B. Ändere <code>float</code>, <code>position</code> und <code>display</code> und beobachte,
          ob B nachrückt. Wechsle dann den Formatting Context des Containers: Wann schließt er den Float ein, und wann ragt die Margin
          von A heraus?
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented
            label="Ziel: float"
            value={s.float}
            options={[
              { value: 'none', label: 'none' },
              { value: 'left', label: 'left' },
              { value: 'right', label: 'right' },
            ]}
            onChange={set('float')}
          />
          <Select
            label="Ziel: position"
            value={s.position}
            options={[
              { value: 'static', label: 'static' },
              { value: 'relative', label: 'relative' },
              { value: 'absolute', label: 'absolute' },
              { value: 'fixed', label: 'fixed' },
              { value: 'sticky', label: 'sticky' },
            ]}
            onChange={set('position')}
          />
          <Segmented
            label="Ziel: display"
            value={s.display}
            options={[
              { value: 'block', label: 'block' },
              { value: 'inline', label: 'inline' },
              { value: 'flow-root', label: 'flow-root' },
              { value: 'none', label: 'none' },
            ]}
            onChange={set('display')}
          />
          <Select
            label="Container"
            value={s.ctx}
            options={[
              { value: 'block', label: 'display: block (kein BFC)' },
              { value: 'flow-root', label: 'display: flow-root' },
              { value: 'overflow', label: 'overflow: auto' },
              { value: 'flex', label: 'display: flex (Spalte)' },
              { value: 'grid', label: 'display: grid' },
            ]}
            onChange={set('ctx')}
          />
          <Toggle label="Absatz: eigener BFC" hint="display: flow-root am Absatz" checked={s.textBfc} onChange={set('textBfc')} />
          <Toggle
            label="writing-mode: vertical-rl"
            hint="Blockrichtung von rechts nach links"
            checked={s.vertical}
            onChange={set('vertical')}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Normal Flow" html={HTML} css={`${VISUAL_CSS}\n${css}`} minHeight={260} onRender={onRender} />}
      aside={
        <ul className="fp-legend" aria-label="Legende">
          <li>
            <span className="fp-swatch fp-swatch-target" aria-hidden="true" /> Ziel
          </li>
          <li>
            <span className="fp-swatch fp-swatch-container" aria-hidden="true" /> Container (gestrichelt)
          </li>
          <li>
            <span className="fp-swatch fp-swatch-after" aria-hidden="true" /> Element nach dem Container
          </li>
        </ul>
      }
      computed={computed}
      result={<Explain s={s} m={m} />}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: HTML },
      ]}
      note={`Gemessen live in deinem Browser: Für „Platz im Fluss“ blendet die Seite das Ziel kurz mit display: none aus und vergleicht die Position von B. Überlappungen prüft sie mit getBoundingClientRect() und den Zeilen-Rechtecken des Textes.${x.floated && s.position === 'relative' ? ' Bei einem relativ verschobenen Float zählt die ursprüngliche Stelle.' : ''} Farben, Innenabstände und Umrisse dienen nur der Darstellung und stehen nicht im Code.`}
    />
  );
}
