'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Drei kleine Demos zur Lektion „Box Model“. Alle Breiten misst der Browser in der Vorschau.

type Sizing = 'content-box' | 'border-box';
type Display = 'block' | 'inline-block' | 'inline';

const r1 = (n: number) => Math.round(n * 10) / 10;

// Farben nur zur Darstellung (wie in den DevTools). Sie stehen nicht im gezeigten Code.
const LAYERS = `background:linear-gradient(#bfe0ff,#bfe0ff) content-box,linear-gradient(#c8efdc,#c8efdc) padding-box`;
const COLOR_NOTE = <p>Blau ist der Inhalt, grün das Padding, dunkel die Border. Die Farben stehen nicht im Code.</p>;

/* ---------- 1. Was meint width? ---------- */

const SIZING_BORDER = 4;
const SIZING_START = { sizing: 'content-box' as Sizing, width: 160, padding: 20 };
const SIZING_CSS = `body{padding:12px}
.ruler{height:8px;margin-bottom:2px;background:#5b4a63}
.ruler-label{margin:0 0 10px;font:600 13px/1.3 ui-monospace,monospace}
.box{${LAYERS};font-size:14px;line-height:28px;font-weight:600;text-align:center;white-space:nowrap}`;

export function BoxSizingDemo() {
  const [s, setS] = useState(SIZING_START);
  const [m, setM] = useState<{ visible: number; content: number } | null>(null);
  const edges = 2 * s.padding + 2 * SIZING_BORDER;
  const content = s.sizing === 'content-box' ? s.width : Math.max(0, s.width - edges);
  const css = `.box {
  box-sizing: ${s.sizing};
  width: ${s.width}px;
  padding: ${s.padding}px;
  border: ${SIZING_BORDER}px solid #5b4a63;
}`;
  const html = `<div class="ruler" style="width:${s.width}px"></div><p class="ruler-label">width: ${s.width}px</p><div class="box">${content >= 48 ? 'Inhalt' : '&nbsp;'}</div>`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector<HTMLElement>('.box');
    if (!el || !doc.defaultView) return;
    const cs = doc.defaultView.getComputedStyle(el);
    setM({
      visible: el.offsetWidth,
      content: r1(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)),
    });
  }, []);

  let result: ReactNode;
  if (s.sizing === 'content-box') {
    result = (
      <>
        <code>width</code> meint nur den Inhalt. Sichtbar sind {s.width} + 2 × {s.padding} + 2 × {SIZING_BORDER} ={' '}
        <strong>{s.width + edges}px</strong>.
      </>
    );
  } else if (edges > s.width) {
    result = (
      <>
        Padding und Border brauchen schon {edges}px. Der Inhalt wird 0, und die Box ist <strong>breiter</strong> als angegeben.
      </>
    );
  } else {
    result = (
      <>
        <code>width</code> meint alles bis zum Rahmen. Für den Inhalt bleiben {s.width} − 2 × {s.padding} − 2 × {SIZING_BORDER} ={' '}
        <strong>{s.width - edges}px</strong>.
      </>
    );
  }

  return (
    <MiniPlayground
      title="Was meint width?"
      task="Vergleiche die Box mit dem Balken."
      onReset={() => setS(SIZING_START)}
      controls={
        <>
          <Segmented
            label="box-sizing"
            value={s.sizing}
            options={[
              { value: 'content-box', label: 'content-box' },
              { value: 'border-box', label: 'border-box' },
            ]}
            onChange={(sizing) => setS((p) => ({ ...p, sizing }))}
          />
          <Slider label="width" value={s.width} min={40} max={180} step={10} unit="px" onChange={(width) => setS((p) => ({ ...p, width }))} />
          <Slider label="padding" value={s.padding} min={0} max={30} step={2} unit="px" onChange={(padding) => setS((p) => ({ ...p, padding }))} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: (
            <Facts
              items={[
                { label: 'Sichtbare Breite (gemessen)', value: m ? `${m.visible}px` : '…' },
                { label: 'Breite des Inhalts (gemessen)', value: m ? `${m.content}px` : '…' },
              ]}
            />
          ),
        },
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              {COLOR_NOTE}
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Balken in der Länge von width und darunter die Box" html={html} css={`${SIZING_CSS}\n${css}`} minHeight={150} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. Wirkt width auch in der Zeile? ---------- */

const DISPLAY_CSS = `body{padding:12px}
.flow{max-width:300px;margin:0;font-size:15px;line-height:1.6}
.box{background:rgba(191,224,255,.75);font-weight:600}`;
const DISPLAY_HTML =
  '<p class="flow">Text vor der Box in einer Zeile. <span class="box">Inhalt</span> Danach geht der Text weiter und bricht in die nächste Zeile um.</p>';

const DISPLAY_RESULT: Record<Display, ReactNode> = {
  block: 'Die Box steht in einer eigenen Zeile. Breite und alle Abstände wirken.',
  'inline-block': 'Die Box sitzt im Text. Breite und Abstände wirken, die Zeilen machen Platz.',
  inline: (
    <>
      <code>width</code> wirkt nicht. Das Padding oben und unten schiebt keine Zeile weg, es überlappt sie.
    </>
  ),
};

export function BoxDisplayDemo() {
  const [display, setDisplay] = useState<Display>('inline-block');
  const [padding, setPadding] = useState(10);
  const [width, setWidth] = useState<number | null>(null);
  const css = `.box {
  display: ${display};
  box-sizing: border-box;
  width: 140px;
  padding: ${padding}px;
  border: 2px solid #5b4a63;
  margin: 6px;
}`;
  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector<HTMLElement>('.box');
    if (el) setWidth(el.offsetWidth);
  }, []);

  return (
    <MiniPlayground
      title="Wo wirkt width?"
      task="Stell auf inline und erhöhe das Padding."
      onReset={() => {
        setDisplay('inline-block');
        setPadding(10);
      }}
      controls={
        <>
          <Segmented
            label="display"
            value={display}
            options={[
              { value: 'block', label: 'block' },
              { value: 'inline-block', label: 'inline-block' },
              { value: 'inline', label: 'inline' },
            ]}
            onChange={setDisplay}
          />
          <Slider label="padding" value={padding} min={0} max={16} step={2} unit="px" onChange={setPadding} />
        </>
      }
      result={DISPLAY_RESULT[display]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Box in einem Absatz" html={DISPLAY_HTML} css={`${DISPLAY_CSS}\n${css}`} minHeight={176} onRender={onRender} />
      <Facts
        items={[
          { label: 'Gemessen (im CSS: 140px)', value: width === null ? '…' : `${width}px` },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Welcher Messwert enthält was? ---------- */

const MEASURE_CSS = `body{padding:12px}
.stage{display:flow-root;background:#fde7c8}
.box{${LAYERS};font-size:14px;font-weight:600;text-align:center}`;
const MEASURE_START = { border: 4, margin: 10 };

export function BoxMeasureDemo() {
  const [s, setS] = useState(MEASURE_START);
  const [m, setM] = useState<{ offset: number; client: number; margin: string } | null>(null);
  const css = `.box {
  width: 120px;
  padding: 10px;
  border: ${s.border}px solid #5b4a63;
  margin: ${s.margin}px;
}`;
  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector<HTMLElement>('.box');
    if (!el || !doc.defaultView) return;
    setM({ offset: el.offsetWidth, client: el.clientWidth, margin: doc.defaultView.getComputedStyle(el).marginLeft });
  }, []);

  return (
    <MiniPlayground
      title="Was misst offsetWidth?"
      task="Zieh erst border, dann margin. Welche Zahl ändert sich?"
      onReset={() => setS(MEASURE_START)}
      controls={
        <>
          <Slider label="border" value={s.border} min={0} max={12} unit="px" onChange={(border) => setS((p) => ({ ...p, border }))} />
          <Slider label="margin" value={s.margin} min={0} max={24} unit="px" onChange={(margin) => setS((p) => ({ ...p, margin }))} />
        </>
      }
      result={
        <>
          Die Border steckt nur in <code>offsetWidth</code>. Die Margin steckt in keinem von beiden.
        </>
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <p>Orange ist der Platz um die Box, also die Margin und der Rest der Zeile.</p>
              {COLOR_NOTE}
            </>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Box mit Border und Margin"
        html={'<div class="stage"><div class="box">Inhalt</div></div>'}
        css={`${MEASURE_CSS}\n${css}`}
        minHeight={138}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: <code>offsetWidth</code>, value: m ? m.offset : '…' },
          { label: <code>clientWidth</code>, value: m ? m.client : '…' },
          { label: <code>getComputedStyle(el).marginLeft</code>, value: m ? m.margin : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
