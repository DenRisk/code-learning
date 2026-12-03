'use client';

import { useCallback, useState } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';

type Sizing = 'content-box' | 'border-box';
type Display = 'block' | 'inline-block' | 'inline';

const START = { sizing: 'content-box' as Sizing, display: 'block' as Display, width: 180, padding: 24, border: 8, margin: 16 };

// Farben nur zur Darstellung (wie in den DevTools). Sie stehen nicht im gezeigten Code.
const VISUAL_CSS = `.stage{display:flow-root;outline:1px dashed #b9a5c4;outline-offset:-1px}
.nb{padding:6px 10px;background:#f3eef5;color:#5b4a63;font-size:13px}
.flow{margin:8px 0;max-width:34em;line-height:1.6;color:#5b4a63}
.box{background:linear-gradient(#bfe0ff,#bfe0ff) content-box,linear-gradient(#c8efdc,#c8efdc) padding-box;color:#1e1226;font-weight:600}`;

interface Measured {
  offsetWidth: number;
  offsetHeight: number;
  clientWidth: number;
  contentWidth: number;
  contentHeight: number;
}

/** Box-Model-Playground: box-sizing, display, width, padding, border und margin live ändern und nachmessen. */
export default function BoxModelPlayground() {
  const [s, setS] = useState(START);
  const [m, setM] = useState<Measured | null>(null);
  const set = <K extends keyof typeof START>(k: K) => (v: (typeof START)[K]) => setS((p) => ({ ...p, [k]: v }));

  const css = `.box {
  display: ${s.display};
  box-sizing: ${s.sizing};
  width: ${s.width}px;
  padding: ${s.padding}px;
  border: ${s.border}px solid #5b4a63;
  margin: ${s.margin}px;
}`;

  const html =
    s.display === 'block'
      ? `<div class="stage"><div class="nb">Nachbar davor</div><span class="box">Inhalt</span><div class="nb">Nachbar danach</div></div>`
      : `<p class="flow">Hier steht Text vor der Box. <span class="box">Inhalt</span> Danach geht der Text weiter und bricht in die nächste Zeile um. So siehst du, wie die Box im Textfluss sitzt und ob sie die Zeilen wegschiebt.</p>`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector<HTMLElement>('.box');
    if (!el) return;
    const cs = doc.defaultView!.getComputedStyle(el);
    const px = (v: string) => parseFloat(v) || 0;
    setM({
      offsetWidth: el.offsetWidth,
      offsetHeight: el.offsetHeight,
      clientWidth: el.clientWidth,
      contentWidth: el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight),
      contentHeight: el.clientHeight - px(cs.paddingTop) - px(cs.paddingBottom),
    });
  }, []);

  const pb = 2 * s.padding + 2 * s.border;
  const inline = s.display === 'inline';

  const computed: ComputedValue[] = m
    ? inline
      ? [
          { label: 'offsetWidth', value: `${m.offsetWidth}px`, hint: 'Breite ergibt sich aus dem Text' },
          { label: 'offsetHeight', value: `${m.offsetHeight}px`, hint: 'inkl. Padding und Border' },
        ]
      : [
          { label: 'offsetWidth', value: `${m.offsetWidth}px`, hint: 'Inhalt + Padding + Border' },
          { label: 'clientWidth', value: `${m.clientWidth}px`, hint: 'Inhalt + Padding' },
          { label: 'Inhaltsbreite', value: `${m.contentWidth}px`, hint: 'clientWidth − Padding' },
          { label: 'Platz mit Margin', value: `${m.offsetWidth + 2 * s.margin}px`, hint: 'offsetWidth + Margin' },
        ]
    : [];

  let result;
  if (inline) {
    result = (
      <>
        <p>
          Bei <code>display: inline</code> wirkt <code>width</code> nicht. Die Box ist so breit wie ihr Inhalt.
        </p>
        <p>
          Padding und Border oben und unten werden gezeichnet, schieben die Zeilen darüber und darunter aber nicht weg. Sie
          überlappen. Links und rechts schieben Padding, Border und Margin den Text dagegen schon zur Seite.
        </p>
      </>
    );
  } else if (s.sizing === 'content-box') {
    result = (
      <p>
        <code>width: {s.width}px</code> gilt nur für den Inhalt. Padding und Border kommen dazu: {s.width} + 2 × {s.padding} + 2 ×{' '}
        {s.border} = <strong>{s.width + pb}px</strong> sichtbare Breite. Mit Margin braucht die Box {s.width + pb + 2 * s.margin}px
        Platz.
      </p>
    );
  } else if (pb > s.width) {
    result = (
      <p>
        Padding und Border sind zusammen {pb}px breit, mehr als <code>width: {s.width}px</code>. Der Inhalt kann nicht kleiner als
        0 werden. Die Box wird deshalb <strong>{pb}px</strong> breit, nicht {s.width}px.
      </p>
    );
  } else {
    result = (
      <p>
        <code>width: {s.width}px</code> gilt bis einschließlich Border. Für den Inhalt bleiben {s.width} − 2 × {s.padding} − 2 ×{' '}
        {s.border} = <strong>{s.width - pb}px</strong>. Margin liegt außerhalb und zählt nie zu <code>width</code>.
      </p>
    );
  }
  if (s.display === 'inline-block') {
    result = (
      <>
        {result}
        <p>
          <code>inline-block</code> sitzt in der Textzeile wie <code>inline</code>, beachtet aber <code>width</code> und
          schiebt die Zeilen mit Padding, Border und Margin auseinander.
        </p>
      </>
    );
  }

  return (
    <Playground
      title="Box Model und box-sizing"
      task={
        <p>
          Ändere die Werte und schalte <code>box-sizing</code> um. Beobachte, wie sich die sichtbare Breite und die Inhaltsbreite
          verändern. Probiere danach <code>display: inline</code>.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented
            label="box-sizing"
            value={s.sizing}
            options={[
              { value: 'content-box', label: 'content-box' },
              { value: 'border-box', label: 'border-box' },
            ]}
            onChange={set('sizing')}
          />
          <Segmented
            label="display"
            value={s.display}
            options={[
              { value: 'block', label: 'block' },
              { value: 'inline-block', label: 'inline-block' },
              { value: 'inline', label: 'inline' },
            ]}
            onChange={set('display')}
          />
          <Slider label="width" value={s.width} min={40} max={320} unit="px" onChange={set('width')} />
          <Slider label="padding" value={s.padding} min={0} max={60} unit="px" onChange={set('padding')} />
          <Slider label="border" value={s.border} min={0} max={30} unit="px" onChange={set('border')} />
          <Slider label="margin" value={s.margin} min={0} max={60} unit="px" onChange={set('margin')} />
        </>
      }
      preview={<LivePreview title="Vorschau: Box Model" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={180} onRender={onRender} />}
      aside={!inline && m ? <BoxDiagram margin={s.margin} border={s.border} padding={s.padding} content={[m.contentWidth, m.contentHeight]} /> : null}
      computed={computed}
      result={result}
      code={[{ lang: 'css', code: css }]}
      note="Die Werte oben misst dein Browser live in der Vorschau. Die Farben (blau = Inhalt, grün = Padding) dienen nur der Darstellung und stehen nicht im Code."
    />
  );
}

/** Schema wie im Box-Model-Panel der DevTools. Nicht maßstabsgetreu, zeigt die Schichten und ihre Werte. */
function BoxDiagram({ margin, border, padding, content }: { margin: number; border: number; padding: number; content: [number, number] }) {
  const layers = [
    { name: 'margin', value: margin, fill: '#fde7c8', stroke: '#d9a35b' },
    { name: 'border', value: border, fill: '#5b4a63', stroke: '#5b4a63', light: true },
    { name: 'padding', value: padding, fill: '#c8efdc', stroke: '#5fb58c' },
  ];
  const W = 360;
  const H = 210;
  const step = 30;
  return (
    <figure className="pg-diagram">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Schema: Margin ${margin}px, Border ${border}px, Padding ${padding}px, Inhalt ${content[0]} mal ${content[1]} Pixel`}
      >
        {layers.map((l, i) => (
          <g key={l.name}>
            <rect
              x={i * step + 1}
              y={i * (step - 6) + 1}
              width={W - 2 * i * step - 2}
              height={H - 2 * i * (step - 6) - 2}
              rx="6"
              fill={l.fill}
              stroke={l.stroke}
              strokeDasharray={l.name === 'margin' ? '5 4' : undefined}
            />
            <text x={i * step + 10} y={i * (step - 6) + 18} fontSize="12" fill={l.light ? '#fff' : '#1e1226'} fontFamily="ui-monospace, monospace">
              {l.name}
            </text>
            <text
              x={W / 2}
              y={i * (step - 6) + 19}
              fontSize="13"
              textAnchor="middle"
              fontWeight="700"
              fill={l.light ? '#fff' : '#1e1226'}
              fontFamily="ui-monospace, monospace"
            >
              {l.value}
            </text>
          </g>
        ))}
        <rect x={3 * step + 1} y={3 * (step - 6) + 1} width={W - 6 * step - 2} height={H - 6 * (step - 6) - 2} rx="4" fill="#bfe0ff" stroke="#4f8fcf" />
        <text x={W / 2} y={H / 2 + 5} fontSize="15" fontWeight="700" textAnchor="middle" fill="#1e1226" fontFamily="ui-monospace, monospace">
          {content[0]} × {content[1]}
        </text>
      </svg>
      <figcaption>So zeigen die DevTools das Box Model: außen Margin, dann Border, Padding und innen der Inhalt (Breite × Höhe).</figcaption>
    </figure>
  );
}
