'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „float und clear“. Alle Messwerte kommen live aus der Vorschau.

// Nur zur Darstellung, steht nicht im gezeigten Code
const VISUAL_CSS = `body{padding:10px}
.artikel{max-width:320px;border-color:#5b4a63;background:#fff;color:#1e1226}
p{margin:0;font-size:15px;line-height:1.5;color:#1e1226}
.bild,.box2{background:#c8efdc;color:#1e1226;font:13px/1.3 ui-monospace,monospace;outline:1px dashed #2f7d57;outline-offset:-1px;text-align:center}
.box2{background:#e6dcf5;outline-color:#7a5aa6}
.weiter{max-width:324px;background:#fde7c8}`;

const r1 = (n: number) => Math.round(n * 10) / 10;
const px = (v: string) => parseFloat(v) || 0;
const fmt = (n: number) => `${n.toLocaleString('de-DE')} px`;

interface Line {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** Textzeilen eines Absatzes: Range.getClientRects() liefert pro Zeile ein Rechteck */
function linesOf(p: Element): Line[] {
  const range = p.ownerDocument.createRange();
  range.selectNodeContents(p);
  const lines: Line[] = [];
  for (const r of Array.from(range.getClientRects())) {
    if (r.width < 0.5) continue;
    const line = lines.find((l) => Math.abs(l.top - r.top) < 3);
    if (line) {
      line.left = Math.min(line.left, r.left);
      line.right = Math.max(line.right, r.right);
      line.bottom = Math.max(line.bottom, r.bottom);
    } else {
      lines.push({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
    }
  }
  return lines;
}

/** Margin Box eines Elements */
function marginBox(el: Element): Line {
  const r = el.getBoundingClientRect();
  const cs = el.ownerDocument.defaultView!.getComputedStyle(el);
  return {
    top: r.top - px(cs.marginTop),
    bottom: r.bottom + px(cs.marginBottom),
    left: r.left - px(cs.marginLeft),
    right: r.right + px(cs.marginRight),
  };
}

const beside = (l: Line, f: Line) => l.top < f.bottom - 0.5 && l.bottom > f.top + 0.5;

/* ---------- 1. Text weicht aus, die Box nicht ---------- */

type Side = 'none' | 'left' | 'right';
const SIDES = [
  { value: 'none' as const, label: 'none' },
  { value: 'left' as const, label: 'left' },
  { value: 'right' as const, label: 'right' },
];
const FLOW_TEXT =
  'Neben dem Bild sind die Zeilen kürzer. Sobald der Text tiefer reicht als das Bild, nutzen die Zeilen wieder die ganze Breite. Der blaue Hintergrund gehört zum Absatz und läuft hinter dem Bild durch.';

export function FloatTextDemo() {
  const [side, setSide] = useState<Side>('left');
  const [margin, setMargin] = useState(12);
  const [m, setM] = useState<{ total: number; besideCount: number; width: number; display: string; textEdge: number | null; floatEdge: number | null } | null>(null);

  const css = `.artikel {
  border: 2px solid;
}

.bild {
  float: ${side};
  width: 72px;
  height: 72px;
  margin: ${margin}px;
}`;
  const html = `<div class="artikel"><span class="bild">Bild</span><p>${FLOW_TEXT}</p></div>`;

  const onRender = useCallback((doc: Document) => {
    const img = doc.querySelector('.bild');
    const p = doc.querySelector('p');
    const win = doc.defaultView;
    if (!img || !p || !win) return;
    const cs = win.getComputedStyle(img);
    const pr = p.getBoundingClientRect();
    const lines = linesOf(p);
    const f = cs.float === 'none' ? null : marginBox(img);
    const near = f ? lines.filter((l) => beside(l, f)) : [];
    const isLeft = cs.float === 'left';
    setM({
      total: lines.length,
      besideCount: near.length,
      width: r1(pr.width),
      display: cs.display,
      textEdge: near.length ? r1((isLeft ? Math.min(...near.map((l) => l.left)) : Math.max(...near.map((l) => l.right))) - pr.left) : null,
      floatEdge: f ? r1((isLeft ? f.right : f.left) - pr.left) : null,
    });
  }, []);

  return (
    <MiniPlayground
      title="Der Text weicht aus, die Box nicht"
      task="Ändere float und margin. Achte auf die Zeilen und auf den blauen Absatz."
      onReset={() => {
        setSide('left');
        setMargin(12);
      }}
      controls={
        <>
          <Segmented label=".bild { float }" value={side} options={SIDES} onChange={setSide} />
          <Slider label=".bild { margin }" value={margin} min={0} max={24} unit="px" onChange={setMargin} />
        </>
      }
      result={
        side === 'none' ? (
          <>
            Ohne Float ist <code>.bild</code> ein normales <code>span</code>. <code>width</code> und <code>height</code> wirken nicht.
          </>
        ) : m ? (
          <>
            {m.besideCount} von {m.total} Zeilen sind verkürzt. Der Absatz selbst bleibt {fmt(m.width)} breit.
          </>
        ) : (
          'Die Zeilen neben dem Bild sind verkürzt.'
        )
      }
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'display von .bild', value: m.display },
                  { label: 'Breite des Absatzes', value: fmt(m.width) },
                  ...(m.floatEdge !== null && m.textEdge !== null
                    ? [
                        { label: side === 'left' ? 'Margin Box endet bei' : 'Margin Box beginnt bei', value: fmt(m.floatEdge) },
                        { label: side === 'left' ? 'Text beginnt bei' : 'Text endet spätestens bei', value: fmt(m.textEdge) },
                      ]
                    : []),
                ]}
              />
              <p>Gemessen ab der linken Kante des Absatzes.</p>
            </>
          ) : null,
        },
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={'<div class="artikel">\n  <span class="bild">Bild</span>\n  <p>…</p>\n</div>'} /> },
      ]}
    >
      <LivePreview title="Vorschau: Text neben einem Bild mit float" html={html} css={`${VISUAL_CSS}\np{background:#dcebfa}\n${css}`} minHeight={210} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. clear ---------- */

type Clear = 'none' | 'left' | 'right' | 'both';
const CLEARS = [
  { value: 'none' as const, label: 'none' },
  { value: 'left' as const, label: 'left' },
  { value: 'right' as const, label: 'right' },
  { value: 'both' as const, label: 'both' },
];
const CLEAR_RESULT: Record<Clear, ReactNode> = {
  none: 'Der orange Absatz beginnt direkt unter dem kurzen Text. Seine Zeilen stehen zwischen den Floats.',
  left: 'Der Absatz beginnt unter dem linken Float. Der rechte stört ihn weiter.',
  right: 'Der Absatz beginnt unter dem rechten Float. Der ist länger, darum ist auch links alles frei.',
  both: 'Der Absatz beginnt unter dem längeren der beiden Floats.',
};

export function FloatClearDemo() {
  const [clear, setClear] = useState<Clear>('none');
  const [shift, setShift] = useState<number | null>(null);
  const css = `.bild {
  float: left;
  width: 72px;
  height: 64px;
}

.box2 {
  float: right;
  width: 72px;
  height: 112px;
}

.weiter {
  clear: ${clear};
}`;
  const html =
    '<div class="artikel"><span class="bild">left</span><span class="box2">right</span><p>Kurzer Text.</p><p class="weiter">Nächster Absatz</p></div>';

  const onRender = useCallback((doc: Document) => {
    const next = doc.querySelector<HTMLElement>('.weiter');
    if (!next) return;
    // Oberkante mit clear minus Oberkante ohne clear
    const top = next.getBoundingClientRect().top;
    next.style.clear = 'none';
    const without = next.getBoundingClientRect().top;
    next.removeAttribute('style');
    setShift(r1(top - without));
  }, []);

  return (
    <MiniPlayground
      title="Unter welchen Float rutscht der Absatz?"
      task="Sag vorher, wo der orange Absatz landet."
      onReset={() => setClear('none')}
      controls={<Segmented label=".weiter { clear }" value={clear} options={CLEARS} onChange={setClear} />}
      result={CLEAR_RESULT[clear]}
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={'<div class="artikel">\n  <span class="bild">left</span>\n  <span class="box2">right</span>\n  <p>Kurzer Text.</p>\n  <p class="weiter">Nächster Absatz</p>\n</div>'} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: zwei Floats und ein Absatz mit clear"
        html={html}
        css={`${VISUAL_CSS}\n.artikel{display:flow-root;border:2px solid}\n${css}`}
        minHeight={164}
        onRender={onRender}
      />
      <Facts items={[{ label: 'Durch clear verschoben (gemessen)', value: shift === null ? '…' : fmt(shift) }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Container einschließen ---------- */

type Fix = 'none' | 'neighbour' | 'clearfix' | 'overflow' | 'flow-root';
const FIXES = [
  { value: 'none' as const, label: 'keine' },
  { value: 'neighbour' as const, label: 'clear: both am nächsten Absatz' },
  { value: 'clearfix' as const, label: 'Clearfix mit ::after' },
  { value: 'overflow' as const, label: 'overflow: hidden' },
  { value: 'flow-root' as const, label: 'display: flow-root' },
];
const FIX_CSS: Record<Fix, string> = {
  none: '',
  neighbour: '\n\n.weiter {\n  clear: both;\n}',
  clearfix: '\n\n.artikel::after {\n  content: "";\n  display: block;\n  clear: both;\n}',
  overflow: '\n\n.artikel {\n  overflow: hidden;\n}',
  'flow-root': '\n\n.artikel {\n  display: flow-root;\n}',
};
const FIX_RESULT: Record<Fix, ReactNode> = {
  none: 'Der Rahmen endet unter dem Text. Das Bild ragt heraus und drängt den nächsten Absatz zur Seite.',
  neighbour: 'Der nächste Absatz steht jetzt richtig. Der Rahmen schließt das Bild aber weiter nicht ein.',
  clearfix: 'Ein leerer Block rutscht unter das Bild. Er zählt für die Höhe, darum reicht der Rahmen jetzt bis dorthin.',
  overflow: 'Der Rahmen schließt das Bild ein. Nebenwirkung: Alles, was über den Rand ragt, wird abgeschnitten.',
  'flow-root': 'Der Rahmen schließt das Bild ein, und zwar ohne Nebenwirkung.',
};

export function FloatContainDemo() {
  const [fix, setFix] = useState<Fix>('none');
  const [m, setM] = useState<{ height: number; overhang: number } | null>(null);
  const css = `.artikel {
  border: 2px solid;
  padding: 8px;
}

.bild {
  float: left;
  width: 80px;
  height: 80px;
  margin-right: 12px;
}${FIX_CSS[fix]}`;
  const html =
    '<div class="artikel"><span class="bild">Bild</span><p>Kurzer Text neben dem Bild.</p></div><p class="weiter">Der nächste Absatz steht nach dem Container.</p>';

  const onRender = useCallback((doc: Document) => {
    const art = doc.querySelector('.artikel');
    const img = doc.querySelector('.bild');
    const win = doc.defaultView;
    if (!art || !img || !win) return;
    const r = art.getBoundingClientRect();
    const cs = win.getComputedStyle(art);
    const contentBottom = r.bottom - px(cs.borderBottomWidth) - px(cs.paddingBottom);
    setM({ height: r1(r.height), overhang: r1(Math.max(0, marginBox(img).bottom - contentBottom)) });
  }, []);

  return (
    <MiniPlayground
      title="Schließt der Rahmen das Bild ein?"
      task="Probier die Lösungen nacheinander. Welche repariert den Rahmen nicht?"
      onReset={() => setFix('none')}
      controls={<Select label="Lösung" value={fix} options={FIXES} onChange={setFix} />}
      result={FIX_RESULT[fix]}
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={'<div class="artikel">\n  <span class="bild">Bild</span>\n  <p>Kurzer Text …</p>\n</div>\n<p class="weiter">Der nächste Absatz …</p>'} /> },
      ]}
    >
      <LivePreview title="Vorschau: Container mit Rahmen und gefloatetem Bild" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={176} onRender={onRender} />
      <Facts
        items={[
          { label: 'Höhe des Containers', value: m ? fmt(m.height) : '…' },
          {
            label: 'Bild ragt aus dem Inhaltsbereich',
            value: m ? fmt(m.overhang) : '…',
            tone: m ? (m.overhang > 0.5 ? 'bad' : 'good') : undefined,
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. shape-outside ---------- */

const SHAPE_TEXT = 'Der Text beginnt neben dem Float. Sieh dir die linke Kante der Zeilen an: Ist sie gerade, oder folgt sie dem Kreis?';

export function FloatShapeDemo() {
  const [shape, setShape] = useState(false);
  const [round, setRound] = useState(true);
  const [m, setM] = useState<{ min: number; max: number; supported: boolean } | null>(null);
  const css = `.bild {
  float: left;
  width: 120px;
  height: 120px;${shape ? '\n  shape-outside: circle();' : ''}${round ? '\n  border-radius: 50%;' : ''}
}`;
  const html = `<div class="artikel"><span class="bild"></span><p>${SHAPE_TEXT}</p></div>`;

  const onRender = useCallback((doc: Document) => {
    const img = doc.querySelector('.bild');
    const p = doc.querySelector('p');
    const win = doc.defaultView;
    if (!img || !p || !win) return;
    const f = marginBox(img);
    const left = p.getBoundingClientRect().left;
    const starts = linesOf(p)
      .filter((l) => beside(l, f))
      .map((l) => l.left - left);
    if (!starts.length) return;
    setM({
      min: r1(Math.min(...starts)),
      max: r1(Math.max(...starts)),
      supported: (win.getComputedStyle(img).getPropertyValue('shape-outside') || 'none') !== 'none',
    });
  }, []);

  let result: ReactNode;
  if (shape && m && !m.supported) result = 'Dein Browser kennt diese Form nicht. Der Text fließt weiter um das Rechteck.';
  else if (shape && round) result = 'Der Text folgt dem Kreis, und das Bild sieht auch rund aus.';
  else if (shape) result = 'Der Text folgt einem Kreis. Gezeichnet wird aber ein Quadrat, darum läuft der Text über dessen Ecken.';
  else if (round) result = 'Das Bild sieht rund aus. Der Text fließt trotzdem um das Rechteck herum.';
  else result = 'Der Text fließt um das Rechteck, alle Zeilen beginnen an derselben Stelle.';

  return (
    <MiniPlayground
      title="Runde Form, runder Textfluss?"
      task="Schalte beides einzeln. Was ändert den Textfluss, was nur das Aussehen?"
      onReset={() => {
        setShape(false);
        setRound(true);
      }}
      controls={
        <>
          <Toggle label="shape-outside: circle()" checked={shape} onChange={setShape} />
          <Toggle label="border-radius: 50%" checked={round} onChange={setRound} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Text neben einem runden Float"
        html={html}
        css={`${VISUAL_CSS}\n.artikel{display:flow-root}\n.bild{outline:0;background:#9fdcbf}\n${css}`}
        minHeight={156}
        onRender={onRender}
      />
      <Facts items={[{ label: 'Zeilen beginnen bei', value: m ? (m.min === m.max ? fmt(m.min) : `${m.min.toLocaleString('de-DE')} bis ${fmt(m.max)}`) : '…' }]} />
    </MiniPlayground>
  );
}
