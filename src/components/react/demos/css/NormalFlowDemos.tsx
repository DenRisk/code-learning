'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „Normal Flow“. Alle Abstände und Überlappungen misst der Browser in der Vorschau.

// Nur zur Darstellung: Farben, Innenabstände und Umrisse. Sie stehen nicht im gezeigten Code.
// outline statt border, damit der Rahmen das Layout (und das Margin Collapsing) nicht verändert.
const VISUAL_CSS = `*,*::before,*::after{box-sizing:border-box}
body{padding:12px;font-size:15px;line-height:1.5}
.stage{display:flow-root}
.container{background:#f3eef5;outline:2px dashed #8c7799}
.a,.b,.c,.target,.float,.after{padding:5px 10px}
.a{background:#bfe0ff}
.b{background:#c8efdc}
.c{background:#e4dcf7}
.target,.float{background:rgba(247,182,207,.8);font-weight:700;outline:2px solid #c21366;outline-offset:-2px}
.after{background:#fde7c8}
.text{padding:2px 6px}`;

const px = (v: number) => `${Math.round(v * 10) / 10}px`.replace('-', '−');

function overlaps(a: DOMRect, b: DOMRect) {
  return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
}

/* ---------- 1. Blockrichtung und Inlinerichtung ---------- */

type Mode = 'horizontal-tb' | 'vertical-rl';
type FloatValue = 'none' | 'left' | 'right';

export function FlowDirectionDemo() {
  const [mode, setMode] = useState<Mode>('horizontal-tb');
  const [float, setFloat] = useState<FloatValue>('none');
  const [second, setSecond] = useState('…');
  const vertical = mode === 'vertical-rl';
  const css = `.stage {
  writing-mode: ${mode};${vertical ? '\n  inline-size: 130px; /* die Höhe */' : ''}
}${float === 'none' ? '' : `\n\n.float {\n  float: ${float};\n}`}`;
  const html = `<div class="stage">${float === 'none' ? '' : '<div class="float">Float</div>'}<div class="a">Block 1</div><div class="b">Block 2</div><div class="c">Block 3</div></div>`;

  const onRender = useCallback((doc: Document) => {
    const a = doc.querySelector('.a')?.getBoundingClientRect();
    const b = doc.querySelector('.b')?.getBoundingClientRect();
    if (a && b) setSecond(b.top >= a.bottom - 0.5 ? 'unter Block 1' : b.right <= a.left + 0.5 ? 'links von Block 1' : 'rechts von Block 1');
  }, []);

  return (
    <MiniPlayground
      title="Wohin stapeln sich Blöcke?"
      task="Dreh die Schrift. Nimm dann float: left."
      onReset={() => {
        setMode('horizontal-tb');
        setFloat('none');
      }}
      controls={
        <>
          <Segmented
            label="writing-mode"
            value={mode}
            options={[
              { value: 'horizontal-tb', label: 'horizontal-tb' },
              { value: 'vertical-rl', label: 'vertical-rl' },
            ]}
            onChange={setMode}
          />
          <Segmented
            label="float vor Block 1"
            value={float}
            options={[
              { value: 'none', label: 'ohne' },
              { value: 'left', label: 'left' },
              { value: 'right', label: 'right' },
            ]}
            onChange={setFloat}
          />
        </>
      }
      result={
        <>
          {vertical
            ? 'Zeilen laufen nach unten, Blöcke stapeln sich nach links.'
            : 'Zeilen laufen nach rechts, Blöcke stapeln sich nach unten.'}
          {float !== 'none' && vertical && (
            <>
              {' '}
              <code>{float}</code> meint jetzt {float === 'left' ? 'oben' : 'unten'}.
            </>
          )}
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: drei Blöcke in der gewählten Schreibrichtung" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={154} onRender={onRender} />
      <Facts
        items={[{ label: 'Block 2 (gemessen)', value: second }]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Rückt B nach? ---------- */

type TargetRule = 'static' | 'relative' | 'float' | 'absolute' | 'none';
const TARGET_OPTIONS: { value: TargetRule; label: string; decl: string }[] = [
  { value: 'static', label: 'nichts (position: static)', decl: '' },
  { value: 'relative', label: 'position: relative', decl: '  position: relative;\n  top: 12px;\n  left: 24px;\n' },
  { value: 'float', label: 'float: left', decl: '  float: left;\n  margin-right: 10px;\n' },
  { value: 'absolute', label: 'position: absolute', decl: '  position: absolute;\n  top: 24px;\n  right: 24px;\n' },
  { value: 'none', label: 'display: none', decl: '  display: none;\n' },
];

const TARGET_RESULT: Record<TargetRule, ReactNode> = {
  static: 'Im Fluss: Das Ziel nimmt Platz ein, B beginnt darunter.',
  relative: 'Im Fluss: Das Ziel ist nur optisch verschoben. Sein Platz bleibt frei, B rückt nicht nach.',
  float: 'Nicht im Fluss: Die Box von B rückt nach oben und liegt unter dem Float. Nur ihr Text weicht aus.',
  absolute: 'Nicht im Fluss: B rückt nach oben, der Text weicht nicht aus. Das Ziel liegt über dem Inhalt.',
  none: 'Das Ziel hat gar keine Box. B rückt nach oben.',
};

export function FlowTargetDemo() {
  const [rule, setRule] = useState<TargetRule>('static');
  const [delta, setDelta] = useState<number | null>(null);
  const css = `.target {
${TARGET_OPTIONS.find((o) => o.value === rule)?.decl}  width: 40%;
  height: 60px;
}`;
  const html =
    '<div class="stage container"><div class="a">A</div><div class="target">Ziel</div><div class="b">B mit etwas Text, der über mehrere Zeilen läuft und dem Ziel ausweichen kann.</div></div>';

  const onRender = useCallback((doc: Document) => {
    const target = doc.querySelector<HTMLElement>('.target');
    const b = doc.querySelector('.b');
    if (!target || !b) return;
    // Vergleich: Wo stünde B, wenn das Ziel keine Box hätte?
    const top = b.getBoundingClientRect().top;
    target.style.display = 'none';
    const without = b.getBoundingClientRect().top;
    target.removeAttribute('style');
    setDelta(top - without);
  }, []);

  return (
    <MiniPlayground
      title="Rückt B nach?"
      task="Sag vorher, ob das Ziel im Fluss bleibt. Achte auf B."
      onReset={() => setRule('static')}
      controls={<Select label="Das Ziel bekommt" value={rule} options={TARGET_OPTIONS} onChange={setRule} />}
      result={TARGET_RESULT[rule]}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <p>
                Für die Messung blendet die Seite das Ziel kurz mit <code>display: none</code> aus und vergleicht, wo B steht.
              </p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: A, das Ziel und B" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={210} onRender={onRender} />
      <Facts items={[{ label: 'Platz im Fluss (gemessen)', value: delta === null ? '…' : px(delta) }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Was ändert ein neuer BFC am Container? ---------- */

type ContainerRule = 'block' | 'relative' | 'flow-root' | 'overflow';
const CONTAINER_OPTIONS: { value: ContainerRule; label: string; decl: string }[] = [
  { value: 'block', label: 'nichts (display: block)', decl: 'display: block;' },
  { value: 'relative', label: 'position: relative', decl: 'position: relative;' },
  { value: 'flow-root', label: 'display: flow-root', decl: 'display: flow-root;' },
  { value: 'overflow', label: 'overflow: auto', decl: 'overflow: auto;' },
];

const CONTAINER_RESULT: Record<ContainerRule, ReactNode> = {
  block: 'Kein eigener BFC: Der Float ragt unten heraus, die Margin von A oben.',
  relative: (
    <>
      <code>position: relative</code> erzeugt keinen BFC. Es ändert sich nichts.
    </>
  ),
  'flow-root': 'Neuer BFC: Der Container schließt den Float ein, und die Margin von A bleibt innen.',
  overflow: 'Auch ein neuer BFC. Nebenwirkung: Ragt Inhalt heraus, bekommt der Container Scrollbalken.',
};

export function FlowContainerDemo() {
  const [rule, setRule] = useState<ContainerRule>('block');
  const [m, setM] = useState<{ contains: boolean; edge: number } | null>(null);
  const css = `.container {
  ${CONTAINER_OPTIONS.find((o) => o.value === rule)?.decl}
}

.a {
  margin-top: 16px;
}

.float {
  float: left;
  width: 40%;
  height: 84px;
  margin-right: 10px;
}`;
  const html =
    '<div class="stage"><div class="container"><div class="a">A</div><div class="float">Float</div><div>Kurzer Text</div></div><div class="after">Nach dem Container</div></div>';

  const onRender = useCallback((doc: Document) => {
    const rect = (sel: string) => doc.querySelector(sel)?.getBoundingClientRect();
    const c = rect('.container');
    const a = rect('.a');
    const f = rect('.float');
    if (c && a && f) setM({ contains: c.bottom >= f.bottom - 0.5, edge: a.top - c.top });
  }, []);

  return (
    <MiniPlayground
      title="Hält der Container alles zusammen?"
      task="Der Container ist gestrichelt. Welche Regel schließt den Float ein?"
      onReset={() => setRule('block')}
      controls={<Select label="Der Container bekommt" value={rule} options={CONTAINER_OPTIONS} onChange={setRule} />}
      result={CONTAINER_RESULT[rule]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Container mit Float, darunter ein weiteres Element" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={190} onRender={onRender} />
      <Facts
        items={[
          {
            label: 'Float im Container (gemessen)',
            value: m ? (m.contains ? 'ja' : 'nein') : '…',
            tone: m ? (m.contains ? 'good' : 'bad') : undefined,
          },
          { label: 'Rand des Containers bis A', value: m ? px(m.edge) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Weicht der Text aus oder die ganze Box? ---------- */

export function FlowTextDemo() {
  const [bfc, setBfc] = useState(false);
  const [m, setM] = useState<{ width: number; under: boolean } | null>(null);
  const css = `.float {
  float: left;
  width: 35%;
  height: 72px;
  margin-right: 10px;
}

.text {
  background: #c8efdc;
  border: 2px solid #1f6b4a;${bfc ? '\n  display: flow-root;' : ''}
}`;
  const html =
    '<div class="stage"><div class="float">Float</div><div class="text">Ein Absatz mit Rahmen neben einem Float. Achte darauf, wo der Rahmen beginnt und wo der Text steht.</div></div>';

  const onRender = useCallback((doc: Document) => {
    const t = doc.querySelector('.text')?.getBoundingClientRect();
    const f = doc.querySelector('.float')?.getBoundingClientRect();
    if (t && f) setM({ width: t.width, under: overlaps(t, f) });
  }, []);

  return (
    <MiniPlayground
      title="Weicht der Text aus oder die ganze Box?"
      task="Achte auf den grünen Rahmen des Absatzes."
      onReset={() => setBfc(false)}
      controls={<Toggle label="Absatz: display: flow-root" checked={bfc} onChange={setBfc} />}
      result={
        bfc
          ? 'Mit eigenem BFC darf die Box den Float nicht überlappen. Sie wird schmaler und steht daneben.'
          : 'Nur die Zeilen werden kürzer. Die Box selbst beginnt am Rand und liegt unter dem Float.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Float mit einem Absatz daneben" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={190} onRender={onRender} />
      <Facts
        items={[
          { label: 'Breite des Absatzes (gemessen)', value: m ? px(m.width) : '…' },
          { label: 'Box liegt unter dem Float', value: m ? (m.under ? 'ja' : 'nein') : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
