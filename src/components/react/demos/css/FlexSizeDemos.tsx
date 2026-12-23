'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

/*
 * Vier kleine Demos für css/flex-groessen. Alle Breiten misst der Browser in der Vorschau.
 * Zu jeder Messung merken wir uns die Einstellung, mit der gemessen wurde. So passen Satz und Zahl zusammen.
 */

const fmt = (n: number) => (Math.round(n * 10) / 10 || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 });
const px = (n: number) => `${fmt(n)}px`;
const signed = (n: number) => (Math.abs(n) < 0.05 ? '±0px' : `${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}px`);
const near = (a: number, b: number) => Math.abs(a - b) < 1;
const WAIT = 'Wird gemessen, sobald die Vorschau geladen ist.';
const NAMES = ['A', 'B', 'C'];

// Nur zur Darstellung: Farben, Schatten und Outline nehmen keinen Platz ein
const VISUAL = `body{padding:8px}
.container{outline:2px dashed #b9a5c4;outline-offset:2px}
.item{box-shadow:inset 0 0 0 1px #5b4a63;color:#1e1226;font-size:15px;line-height:1.35;text-align:center}
.a{background:#bfe0ff}.b{background:#fde7c8}.c{background:#d4f0cf}`;

/** Breite von Container und Items in der ersten Reihe .container */
function measure(doc: Document) {
  const cont = doc.querySelector('.container');
  if (!cont) return null;
  const box = cont.getBoundingClientRect();
  const rects = Array.from(cont.querySelectorAll('.item')).map((e) => e.getBoundingClientRect());
  if (rects.length === 0) return null;
  return { inner: box.width, w: rects.map((r) => r.width), rest: box.right - rects[rects.length - 1].right };
}
type Measured = NonNullable<ReturnType<typeof measure>>;

const widthFacts = (w: number[]) => w.map((v, i) => ({ label: `Breite von ${NAMES[i]}`, value: px(v) }));

/* ---------- 1. Die Kurzformen ---------- */

type Kw = 'initial' | 'auto' | 'none' | '1';
const KWS = (['initial', 'auto', 'none', '1'] as const).map((v) => ({ value: v, label: v }));

/** maxB: Breite von B ohne Umbruch. Ist B schmaler, wurde geschrumpft. */
function keywordText(kw: Kw, m: Measured & { maxB: number }): string {
  const over = m.rest < -1;
  if (kw === '1')
    return near(Math.max(...m.w), Math.min(...m.w))
      ? `Alle starten bei 0 und bekommen gleich viel. Jedes Item ist ${px(m.w[0])} breit.`
      : 'Alle starten bei 0. B bleibt breiter, weil es nicht schmaler wird als sein längstes Wort.';
  if (kw === 'none')
    return over
      ? `Die Items schrumpfen nicht. Sie ragen ${px(-m.rest)} aus dem Container.`
      : `Jedes Item bleibt so breit wie sein Inhalt. Rechts sind ${px(m.rest)} frei.`;
  if (over) return `Schmaler geht es nicht: Jedes Item ist bei seinem längsten Wort. ${px(-m.rest)} ragen heraus.`;
  if (m.w[1] < m.maxB - 0.5) return 'Der Platz reicht nicht für den Inhalt. B schrumpft, sein Text bricht um.';
  if (kw === 'initial') return `Die Items wachsen nicht. Rechts bleiben ${px(m.rest)} frei.`;
  return 'Der Start ist der Inhalt, verteilt wird nur der Rest. Deshalb ist B breiter als A und C.';
}

export function FlexSizeKeywordDemo() {
  const [kw, setKw] = useState<Kw>('initial');
  const [width, setWidth] = useState(280);
  const [m, setM] = useState<(Measured & { kw: Kw; maxB: number; computed: string }) | null>(null);
  const css = `.container {
  display: flex;
  width: ${width}px;
}
.item {
  flex: ${kw};
}`;

  return (
    <MiniPlayground
      title="flex: initial, auto, none oder 1?"
      task={
        <>
          Vergleiche <code>auto</code> und <code>1</code>. Mach dann den Container schmaler.
        </>
      }
      onReset={() => {
        setKw('initial');
        setWidth(280);
      }}
      controls={
        <>
          <Segmented label="flex bei allen drei Items" value={kw} options={KWS} onChange={setKw} />
          <Slider label="Breite des Containers" value={width} min={180} max={280} step={10} unit="px" onChange={setWidth} />
        </>
      }
      result={m ? keywordText(m.kw, m) : WAIT}
      details={[
        {
          label: 'Messwerte',
          content: m ? <Facts items={[...widthFacts(m.w), { label: 'flex laut Browser', value: m.computed }]} /> : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: drei Items mit verschieden langem Text"
        html={
          '<div class="container"><div class="item a"><span>Kurz</span></div><div class="item b"><span>Ein längerer Text</span></div><div class="item c"><span>Kurz</span></div></div>'
        }
        css={`${VISUAL}\n.item span{display:block;padding:6px 8px}\n${css}`}
        minHeight={72}
        onRender={(doc) => {
          const v = measure(doc);
          const item = doc.querySelector('.item');
          const cs = item && doc.defaultView?.getComputedStyle(item);
          // Unsichtbare, absolut positionierte Kopie von B: Sie nimmt nicht am Flex-Layout teil
          const b = doc.querySelector('.item.b');
          if (!v || !cs || !b) return;
          const copy = b.cloneNode(true) as HTMLElement;
          copy.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;width:max-content';
          b.parentElement!.appendChild(copy);
          const maxB = copy.getBoundingClientRect().width;
          copy.remove();
          setM({ ...v, kw, maxB, computed: `${cs.flexGrow} ${cs.flexShrink} ${cs.flexBasis}` });
        }}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. flex-basis gegen width ---------- */

type Basis = 'auto' | '100px' | 'content';
const BASES = (['auto', '100px', 'content'] as const).map((v) => ({ value: v, label: v }));
type Width = 'auto' | '200px';
const WIDTHS = (['auto', '200px'] as const).map((v) => ({ value: v, label: v }));

export function FlexSizeBasisDemo() {
  const [basis, setBasis] = useState<Basis>('auto');
  const [width, setWidth] = useState<Width>('200px');
  const [m, setM] = useState<{ basis: Basis; width: Width; w: number } | null>(null);
  const css = `.container {
  display: flex;
}
.item {
  width: ${width};
  flex-basis: ${basis};
}`;

  let result: ReactNode = WAIT;
  if (m) {
    let why = '';
    if (m.basis === '100px') why = m.width === 'auto' ? 'So steht es in flex-basis.' : 'flex-basis gewinnt gegen width: 200px.';
    else if (m.basis === 'auto') why = m.width === 'auto' ? 'Beide Werte sind auto, also zählt der Inhalt.' : 'flex-basis: auto übernimmt den Wert von width.';
    else why = m.width === 'auto' ? 'content nimmt die Breite des Inhalts.' : 'content nimmt die Breite des Inhalts, auch gegen width: 200px.';
    result = `Das Item ist ${px(m.w)} breit. ${why}`;
  }

  return (
    <MiniPlayground
      title="Wer gewinnt: flex-basis oder width?"
      task={
        <>
          Das Item hat <code>width: 200px</code>. Bei welcher Basis zählt das noch?
        </>
      }
      onReset={() => {
        setBasis('auto');
        setWidth('200px');
      }}
      controls={
        <>
          <Segmented label="flex-basis" value={basis} options={BASES} onChange={setBasis} />
          <Segmented label="width" value={width} options={WIDTHS} onChange={setWidth} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: ein Flex-Item"
        html={'<div class="container"><div class="item a"><span>Ein Item</span></div></div>'}
        css={`${VISUAL}\n.item span{display:block;padding:6px 0}\n${css}`}
        minHeight={50}
        onRender={(doc) => {
          const v = measure(doc);
          if (v) setM({ basis, width, w: v.w[0] });
        }}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Wachsen und schrumpfen ---------- */

const BASE_PX = [40, 80, 120];
const BASE_SUM = 240;
type Grow = '0' | '1' | '2';
const FACTORS = (['0', '1', '2'] as const).map((v) => ({ value: v, label: v }));

function shareText(m: Measured & { grow: Grow; shrink: Grow }): string {
  const free = m.inner - BASE_SUM;
  if (near(free, 0)) return 'Die Startgrößen passen genau. Es gibt nichts zu verteilen.';
  if (free > 0) {
    const t = `${px(free)} sind frei. `;
    if (m.grow === '1') return `${t}Jedes Item bekommt gleich viel dazu: ${px(m.w[0] - 40)}.`;
    if (m.grow === '2') return `${t}A bekommt doppelt so viel dazu wie B und C: ${px(m.w[0] - 40)} statt ${px(m.w[1] - 80)}.`;
    return `${t}A wächst nicht. B und C bekommen je ${px(m.w[1] - 80)} dazu.`;
  }
  const t = `${px(-free)} fehlen. `;
  if (m.shrink === '1') return `${t}Jedes Item verliert ${fmt((-free / BASE_SUM) * 100)} % seiner Startgröße. Das große gibt also am meisten ab.`;
  if (m.shrink === '2') return `${t}A zählt mit 2 × 40 = 80, genau wie B mit 1 × 80. Beide geben gleich viel ab, C mehr.`;
  return `${t}A schrumpft nicht. B und C geben alles ab, C mehr als B.`;
}

export function FlexSizeShareDemo() {
  const [width, setWidth] = useState(180);
  const [grow, setGrow] = useState<Grow>('1');
  const [shrink, setShrink] = useState<Grow>('1');
  const [m, setM] = useState<(Measured & { grow: Grow; shrink: Grow }) | null>(null);
  const css = `.container {
  display: flex;
  width: ${width}px;
}
.a { flex: ${grow} ${shrink} 40px; }
.b { flex: 1 1 80px; }
.c { flex: 1 1 120px; }`;

  // Gewicht eines Items: flex-grow beim Wachsen, flex-shrink × Startgröße beim Schrumpfen
  const calc = (v: NonNullable<typeof m>) => {
    const free = v.inner - BASE_SUM;
    const growing = free > 0;
    const f = [Number(growing ? v.grow : v.shrink), 1, 1];
    const weight = growing ? f : f.map((x, i) => x * BASE_PX[i]);
    const sum = weight.reduce((a, b) => a + b, 0);
    return { free, growing, weight, sum };
  };
  const k = m ? calc(m) : null;

  return (
    <MiniPlayground
      title="Wer bekommt wie viel?"
      task="Zieh den Container breiter und schmaler. Gib A dann einen anderen Faktor."
      onReset={() => {
        setWidth(180);
        setGrow('1');
        setShrink('1');
      }}
      controls={
        <>
          <Slider label="Breite des Containers" value={width} min={160} max={280} step={10} unit="px" onChange={setWidth} />
          <Segmented label="flex-grow von A" value={grow} options={FACTORS} onChange={setGrow} />
          <Segmented label="flex-shrink von A" value={shrink} options={FACTORS} onChange={setShrink} />
        </>
      }
      result={m ? shareText(m) : WAIT}
      details={[
        {
          label: 'Rechnung',
          content:
            m && k ? (
              <>
                <Facts
                  items={m.w.map((w, i) => ({
                    label: `${NAMES[i]}: Start ${BASE_PX[i]}px`,
                    value: `${signed(w - BASE_PX[i])} = ${px(w)}`,
                  }))}
                />
                <p>
                  Gewichte: {k.weight.map((x, i) => `${NAMES[i]} ${fmt(x)}`).join(', ')}, zusammen {fmt(k.sum)}.{' '}
                  {k.growing ? (
                    <>
                      Beim Wachsen ist das Gewicht <code>flex-grow</code>.
                    </>
                  ) : (
                    <>
                      Beim Schrumpfen ist das Gewicht <code>flex-shrink</code> mal Startgröße.
                    </>
                  )}{' '}
                  {near(k.free, 0) ? null : (
                    <>
                      Beispiel C: {fmt(Math.abs(k.free))} × {fmt(k.weight[2])} ÷ {fmt(k.sum)} = {px((Math.abs(k.free) * k.weight[2]) / k.sum)}.
                    </>
                  )}
                </p>
              </>
            ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: oben das Ergebnis, unten die Startgrößen"
        html={
          '<p>Ergebnis</p><div class="container"><div class="item a">A</div><div class="item b">B</div><div class="item c">C</div></div>' +
          '<p>Startgrößen</p><div class="start"><div class="item a">40</div><div class="item b">80</div><div class="item c">120</div></div>'
        }
        css={`${VISUAL}
p{margin:0 0 4px;font-size:13px;line-height:1.3}
.start{display:flex}
.item{padding:3px 0}
${css}
.container{margin-bottom:10px}
.start .a{flex:none;width:40px}.start .b{flex:none;width:80px}.start .c{flex:none;width:120px}`}
        minHeight={120}
        onRender={(doc) => {
          const v = measure(doc);
          if (v) setM({ ...v, grow, shrink });
        }}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Die Mindestgröße ---------- */

type Min = 'auto' | '0' | 'break';
const MINS = [
  { value: 'auto' as const, label: 'auto' },
  { value: '0' as const, label: '0' },
  { value: 'break' as const, label: '0 mit Umbruch' },
];

export function FlexSizeMinDemo() {
  const [min, setMin] = useState<Min>('auto');
  const [m, setM] = useState<(Measured & { min: Min }) | null>(null);
  const css = `.container {
  display: flex;
}
.item {
  flex: 1;
  min-width: ${min === 'auto' ? 'auto' : '0'};${min === 'break' ? '\n  overflow-wrap: anywhere;' : ''}
}`;

  let result: ReactNode = WAIT;
  if (m) {
    if (m.min === 'auto') result = `B stoppt bei seinem langen Wort: ${px(m.w[1])}. A und C teilen sich den Rest, je ${px(m.w[0])}.`;
    else if (m.min === '0') result = `Alle drei sind ${px(m.w[1])} breit. Das lange Wort passt aber nicht und ragt aus B heraus.`;
    else result = `Alle drei sind ${px(m.w[1])} breit, und das lange Wort bricht in B um.`;
  }

  return (
    <MiniPlayground
      title="Warum ist B breiter?"
      task={
        <>
          Alle drei Items haben <code>flex: 1</code>. Ändere die Mindestgröße.
        </>
      }
      onReset={() => setMin('auto')}
      controls={<Segmented label="min-width der Items" value={min} options={MINS} onChange={setMin} />}
      result={result}
      details={[
        { label: 'Messwerte', content: m ? <Facts items={widthFacts(m.w)} /> : null },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: drei Items mit flex: 1, B enthält ein langes Wort"
        html={
          '<div class="container"><div class="item a"><span>A</span></div><div class="item b"><span>Donaudampfschiff</span></div><div class="item c"><span>C</span></div></div>'
        }
        css={`${VISUAL}
.container{max-width:280px}
.item span{display:block;padding:6px 0}
.b{z-index:1;text-align:left}
${css}`}
        minHeight={72}
        onRender={(doc) => {
          const v = measure(doc);
          if (v) setM({ ...v, min });
        }}
      />
    </MiniPlayground>
  );
}
