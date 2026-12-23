'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „auto-fit und auto-fill“. Spuren und Breiten misst der Browser in der Vorschau.

// Nur zur Darstellung, steht nicht im gezeigten Code. Die Spur-Boxen sind absolut positioniert:
// Sie belegen keine Spur und verhindern das Kollabieren nicht.
const VISUAL_CSS = `body{padding:10px}
.label{margin:0 0 6px;font:700 14px/1.2 ui-monospace,monospace}
.grid + .label{margin-top:14px}
.grid{position:relative;isolation:isolate;max-width:100%;outline:2px dashed #5b4a63;outline-offset:2px}
.item{z-index:1;box-sizing:border-box;min-height:36px;display:grid;place-items:center;border:2px solid #4f8fcf;border-radius:4px;background:#bfe0ff;color:#1e1226;font:700 15px/1 ui-monospace,monospace}
.track{position:absolute;inset:0;display:grid;place-items:center;background:repeating-linear-gradient(135deg,#fbe3ee 0 6px,#fff 6px 12px);outline:1px dashed #c21366;outline-offset:-1px;color:#8f0f4b;font-size:12px}
.zero{position:absolute;top:0;bottom:0;width:0;box-shadow:0 0 0 1.5px #c21366}`;

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const px = (n: number) => `${fmt(n)}px`;
const tracks = (n: number) => (n === 1 ? '1\u00a0Spur' : `${n}\u00a0Spuren`);
const itemsHtml = (n: number) => Array.from({ length: n }, (_, i) => `<div class="item">${i + 1}</div>`).join('');

interface GridM {
  /** Aufgelöster Wert von grid-template-columns */
  raw: string;
  cols: number[];
  /** Breite des Containers */
  w: number;
  itemW: number;
  /** Abstand des ersten Items vom linken Rand */
  offset: number;
  overflow: number;
}

/** Misst ein Raster und zeichnet leere Spuren ein. Eine Linie hinter dem letzten Item steht für kollabierte Spuren. */
function measureGrid(g: HTMLElement): GridM {
  const doc = g.ownerDocument;
  g.querySelectorAll('.track, .zero').forEach((e) => e.remove());
  const raw = doc.defaultView!.getComputedStyle(g).gridTemplateColumns;
  const cols = raw.split(/\s+/).map(parseFloat).filter(Number.isFinite);
  const r = g.getBoundingClientRect();
  const items = Array.from(g.querySelectorAll('.item')).map((i) => i.getBoundingClientRect());
  const right = Math.max(...items.map((i) => i.right));
  const mark = (cls: string, text: string, style: string) => {
    const d = doc.createElement('div');
    d.className = cls;
    d.textContent = text;
    d.setAttribute('style', style);
    g.appendChild(d);
  };
  cols.forEach((c, i) => {
    if (i >= items.length && c > 0.01) mark('track', 'leer', `grid-column:${i + 1} / ${i + 2}`);
  });
  if (cols.some((c) => c < 0.01)) mark('zero', '', `left:${right - r.left}px`);
  return { raw, cols, w: r.width, itemW: items[0].width, offset: items[0].left - r.left, overflow: Math.max(0, right - r.right) };
}

/** Misst alle Raster der Vorschau, in der Reihenfolge im HTML */
function useGrids() {
  const [m, setM] = useState<GridM[] | null>(null);
  const onRender = useCallback((doc: Document) => {
    const next = Array.from(doc.querySelectorAll<HTMLElement>('.grid')).map(measureGrid);
    setM((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);
  return [m, onRender] as const;
}

/* ---------- 1. Zählen ---------- */

type CountMax = '1fr' | '90px';

export function AutoFitCountDemo() {
  const [width, setWidth] = useState(230);
  const [gap, setGap] = useState(8);
  const [max, setMax] = useState<CountMax>('1fr');
  const [m, onRender] = useGrids();
  const css = `.grid {
  display: grid;
  width: ${width}px;
  gap: ${gap}px;
  grid-template-columns:
    repeat(auto-fill, minmax(60px, ${max}));
}`;
  const unit = max === '1fr' ? 60 : 90;
  const n = m?.[0].cols.length ?? 0;
  const need = (k: number) => k * unit + (k - 1) * gap;
  const sum = (k: number) => (k > 1 ? `${k} · ${unit} + ${k - 1} · ${gap} = ${need(k)}px` : `${unit}px`);

  return (
    <MiniPlayground
      title="Wie viele Spuren passen?"
      task="Vergrößere das gap, bis eine Spur verschwindet. Nimm danach das feste max."
      onReset={() => {
        setWidth(230);
        setGap(8);
        setMax('1fr');
      }}
      controls={
        <>
          <Slider label="Breite des Containers" value={width} min={100} max={270} step={10} unit="px" onChange={setWidth} />
          <Slider label="gap" value={gap} min={0} max={32} step={4} unit="px" onChange={setGap} />
          <Segmented
            label="max in minmax(60px, …)"
            value={max}
            options={[
              { value: '1fr', label: '1fr' },
              { value: '90px', label: '90px' },
            ]}
            onChange={setMax}
          />
        </>
      }
      result={
        m && (
          <>
            Gezählt wird mit dem {max === '1fr' ? 'min' : 'festen max'}, also {unit}px. {tracks(n)}: {sum(n)} passt in {px(m[0].w)}.{' '}
            {tracks(n + 1)} bräuchten {need(n + 1)}px.
          </>
        )
      }
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        { label: 'Messwerte', content: m && <Facts items={[{ label: 'grid-template-columns', value: m[0].raw }]} /> },
      ]}
    >
      <LivePreview title="Vorschau: Raster mit auto-fill und einem Item" html={`<div class="grid">${itemsHtml(1)}</div>`} css={`${VISUAL_CSS}\n${css}`} minHeight={58} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. auto-fill gegen auto-fit ---------- */

const PAIR = (items: number) =>
  `<p class="label">auto-fill</p><div class="grid fill">${itemsHtml(items)}</div><p class="label">auto-fit</p><div class="grid fit">${itemsHtml(items)}</div>`;

const pairCss = (max: string, extra = '') => `.grid {
  display: grid;
  width: 270px;
  gap: 8px;${extra}
}
.fill {
  grid-template-columns:
    repeat(auto-fill, minmax(60px, ${max}));
}
.fit {
  grid-template-columns:
    repeat(auto-fit, minmax(60px, ${max}));
}`;

export function AutoFitEmptyDemo() {
  const [items, setItems] = useState(2);
  const [m, onRender] = useGrids();
  const css = pairCss('1fr');
  let result: ReactNode = null;
  if (m) {
    const n = m[0].cols.length;
    const empty = n - Math.min(items, n);
    result =
      empty > 0 ? (
        <>
          Es passen {tracks(n)}, {empty} davon {empty === 1 ? 'ist' : 'sind'} leer. Bei auto-fit {empty === 1 ? 'hat sie' : 'haben sie'} 0px (rote Linie),
          die Items füllen die Zeile.
        </>
      ) : (
        <>Die erste Zeile ist voll. Keine Spur ist leer, beide Raster sind gleich.</>
      );
  }
  return (
    <MiniPlayground
      title="Was passiert mit leeren Spuren?"
      task="Erhöhe die Anzahl, bis beide Raster gleich aussehen."
      onReset={() => setItems(2)}
      controls={<Slider label="Anzahl Items" value={items} min={1} max={4} onChange={setItems} />}
      result={result}
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'Messwerte',
          content: m && (
            <Facts
              items={[
                { label: 'Spuren bei auto-fill', value: m[0].raw },
                { label: 'Spuren bei auto-fit', value: m[1].raw },
              ]}
            />
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: oben auto-fill, unten auto-fit" html={PAIR(items)} css={`${VISUAL_CSS}\n${css}`} minHeight={148} onRender={onRender} />
      <Facts items={[{ label: 'Item-Breite: fill / fit', value: m ? `${fmt(m[0].itemW)} / ${px(m[1].itemW)}` : '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Festes max ---------- */

type FixedMax = '1fr' | '80px';
type Justify = 'normal' | 'center';

export function AutoFitFixedMaxDemo() {
  const [max, setMax] = useState<FixedMax>('80px');
  const [justify, setJustify] = useState<Justify>('normal');
  const [m, onRender] = useGrids();
  const css = pairCss(max, justify === 'center' ? '\n  justify-content: center;' : '');
  let result: ReactNode = null;
  if (m) {
    const [fill, fit] = m;
    if (max === '1fr')
      result = (
        <>
          Mit 1fr wachsen die Items bei auto-fit auf {px(fit.itemW)}, bei auto-fill nur auf {px(fill.itemW)}. Es bleibt kein Platz übrig, den
          justify-content verteilen kann.
        </>
      );
    else if (justify === 'normal')
      result = <>Kein Unterschied zu sehen: Die Items sind in beiden Rastern {px(fill.itemW)} breit und stehen links.</>;
    else
      result = (
        <>
          auto-fill zentriert die leere Spur mit: Item 1 beginnt bei {px(fill.offset)}. auto-fit zentriert nur die Items: Item 1 beginnt bei{' '}
          {px(fit.offset)}.
        </>
      );
  }
  return (
    <MiniPlayground
      title="Festes max: Wo ist der Unterschied?"
      task="Zentriere die Spuren. Dann wird der Unterschied sichtbar."
      onReset={() => {
        setMax('80px');
        setJustify('normal');
      }}
      controls={
        <>
          <Segmented
            label="justify-content"
            value={justify}
            options={[
              { value: 'normal', label: 'normal' },
              { value: 'center', label: 'center' },
            ]}
            onChange={setJustify}
          />
          <Segmented
            label="max in minmax(60px, …)"
            value={max}
            options={[
              { value: '80px', label: '80px' },
              { value: '1fr', label: '1fr' },
            ]}
            onChange={setMax}
          />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: oben auto-fill, unten auto-fit, je zwei Items" html={PAIR(2)} css={`${VISUAL_CSS}\n${css}`} minHeight={148} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 4. Überlauf ---------- */

export function AutoFitOverflowDemo() {
  const [width, setWidth] = useState(140);
  const [clamp, setClamp] = useState(false);
  const [m, onRender] = useGrids();
  const css = `.grid {
  display: grid;
  width: ${width}px;
  gap: 8px;
  grid-template-columns:
    repeat(auto-fit, minmax(${clamp ? 'min(100%, 180px)' : '180px'}, 1fr));
}`;
  const g = m?.[0];
  const over = g ? g.overflow > 0.5 : false;
  return (
    <MiniPlayground
      title="Zu schmal für das Minimum"
      task="Das Raster ragt heraus. Schalte min() ein und zieh den Container danach breiter."
      onReset={() => {
        setWidth(140);
        setClamp(false);
      }}
      controls={
        <>
          <Slider label="Breite des Containers" value={width} min={100} max={260} step={10} unit="px" onChange={setWidth} />
          <Toggle label="min(100%, 180px) statt 180px" checked={clamp} onChange={setClamp} />
        </>
      }
      result={
        g &&
        (over ? (
          <>Die eine Spur wird nicht schmaler als ihr min. Sie ragt {px(g.overflow)} aus dem Container (gestrichelt).</>
        ) : g.w < 180 ? (
          <>min(100%, 180px) nimmt den kleineren Wert, also die Breite des Containers. Nichts ragt heraus.</>
        ) : (
          <>Der Container ist mindestens 180px breit. Die Spur füllt ihn aus, mit und ohne min().</>
        ))
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: schmaler Container mit zwei Items" html={`<div class="grid">${itemsHtml(2)}</div>`} css={`${VISUAL_CSS}\n${css}`} minHeight={102} onRender={onRender} />
      <Facts
        items={[
          { label: 'Breite der Spur', value: g ? px(g.cols[0]) : '…' },
          { label: 'Überlauf', value: g ? px(g.overflow) : '…', tone: g ? (over ? 'bad' : 'good') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}
