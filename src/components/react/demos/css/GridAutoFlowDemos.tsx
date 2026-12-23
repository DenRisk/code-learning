'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „grid-auto-flow und Ausrichtung“:
// zwei zum Auto-Placement, zwei zur Ausrichtung. Alle Zahlen misst der Browser in der Vorschau.

// Nur zur Darstellung, steht nicht im gezeigten Code. Löcher und Bereiche sind absolut positioniert:
// Sie nehmen am Auto-Placement nicht teil.
const VISUAL_CSS = `body{padding:10px}
.grid{position:relative;max-width:100%;outline:1px dashed #b9a5c4;outline-offset:3px}
.item{display:flex;align-items:center;justify-content:center;box-sizing:border-box;border:2px solid #4f8fcf;border-radius:4px;background:#dcecff;color:#1e1226;font:700 15px/1 ui-monospace,monospace}
.item.span{border-color:#b45309;background:#fde7c8}
.item.fix{border-color:#c21366;background:#fbd0e3}
.hole{position:absolute;inset:0;box-sizing:border-box;display:grid;place-items:center;border:2px dashed #7c3aed;border-radius:4px;color:#5b21b6;font-size:12px}
.area{position:absolute;inset:0;border:2px dashed #15803d;pointer-events:none}`;

const r1 = (n: number) => Math.round(n * 10) / 10;
const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const px = (n: number) => `${fmt(n)}px`;
const near = (a: number, b: number) => Math.abs(a - b) < 1;

function setIfChanged<T>(next: T) {
  return (prev: T | null) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
}

/** Kanten der Spuren aus den aufgelösten Spurgrößen. Gilt nur, wenn die Spuren am Anfang des Containers beginnen. */
function trackCenters(value: string, gap: number) {
  let pos = 0;
  return value
    .split(/\s+/)
    .map(parseFloat)
    .filter(Number.isFinite)
    .map((size) => {
      const mid = pos + size / 2;
      pos += size + gap;
      return mid;
    });
}

interface Placement {
  /** Nummern der Items, zeilenweise gelesen */
  visual: number[];
  holes: number;
  /** Zeile und Spalte je Item, ab 1 */
  pos: { n: number; row: number; col: number }[];
}

/** Misst, wo die Items gelandet sind, und zeichnet leere Zellen vor dem letzten Item als „Loch“ ein. */
function measurePlacement(doc: Document): Placement | null {
  const win = doc.defaultView;
  const grid = doc.querySelector<HTMLElement>('.grid');
  if (!win || !grid) return null;
  grid.querySelectorAll('.hole').forEach((h) => h.remove());
  const cs = win.getComputedStyle(grid);
  const cols = trackCenters(cs.gridTemplateColumns, parseFloat(cs.columnGap) || 0);
  const rows = trackCenters(cs.gridTemplateRows, parseFloat(cs.rowGap) || 0);
  const g = grid.getBoundingClientRect();
  const items = Array.from(grid.querySelectorAll<HTMLElement>('.item')).map((el) => ({
    n: Number(el.textContent),
    r: el.getBoundingClientRect(),
  }));
  const pos: Placement['pos'] = [];
  const empty: [number, number][] = [];
  rows.forEach((y, r) =>
    cols.forEach((x, c) => {
      const hit = items.find((i) => i.r.left < g.left + x && i.r.right > g.left + x && i.r.top < g.top + y && i.r.bottom > g.top + y);
      if (!hit) empty.push([r, c]);
      else if (!pos.some((p) => p.n === hit.n)) pos.push({ n: hit.n, row: r + 1, col: c + 1 });
      // Leere Zellen hinter dem letzten Item sind das Ende des Grids, kein Loch
      if (hit)
        empty.splice(0).forEach(([hr, hc]) => {
          const d = doc.createElement('div');
          d.className = 'hole';
          d.textContent = 'Loch';
          d.style.gridArea = `${hr + 1} / ${hc + 1} / ${hr + 2} / ${hc + 2}`;
          grid.appendChild(d);
        });
    }),
  );
  return { visual: pos.map((p) => p.n), holes: grid.querySelectorAll('.hole').length, pos };
}

const holesText = (n: number) => (n === 0 ? 'Kein Loch' : n === 1 ? '1 Loch' : `${n} Löcher`);

/* ---------- 1. dense ---------- */

type Flow = 'row' | 'row dense';
const SPANS = [1, 2, 1, 3, 1, 2, 1];
const DENSE_HTML = `<div class="grid">${SPANS.map((s, i) => `<div class="item${s > 1 ? ` span s${s}` : ''}">${i + 1}</div>`).join('')}</div>`;

export function GridDenseDemo() {
  const [flow, setFlow] = useState<Flow>('row');
  const [m, setM] = useState<Placement | null>(null);
  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(3, 64px);
  grid-auto-rows: 32px;
  grid-auto-flow: ${flow};
  gap: 6px;
}
.s2 { grid-column: span 2; }
.s3 { grid-column: span 3; }`;
  const onRender = useCallback((doc: Document) => setM(setIfChanged(measurePlacement(doc))), []);
  const jumps = m ? m.visual.some((n, i) => n !== i + 1) : false;

  return (
    <MiniPlayground
      title="Löcher füllen mit dense"
      task="Schalte dense ein. Welche Items springen nach oben?"
      onReset={() => setFlow('row')}
      controls={
        <Segmented
          label="grid-auto-flow"
          value={flow}
          options={[
            { value: 'row', label: 'row' },
            { value: 'row dense', label: 'row dense' },
          ]}
          onChange={setFlow}
        />
      }
      result={
        m && (
          <>
            {holesText(m.holes)}.{' '}
            {jumps
              ? 'Kleine Items sind nach vorn gesprungen, die Tab-Taste springt jetzt hin und her.'
              : 'Der Cursor geht nur vorwärts und füllt die leeren Zellen nicht.'}
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: sieben Items, einige sind breiter" html={DENSE_HTML} css={`${VISUAL_CSS}\n${css}`} minHeight={204} onRender={onRender} />
      <Facts
        items={[
          { label: 'Sichtbar (gemessen)', value: m ? m.visual.join(' ') : '…' },
          { label: 'Tab-Taste (DOM)', value: SPANS.map((_, i) => i + 1).join(' ') },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Feste Zeile oder feste Spalte ---------- */

type Fix = 'none' | 'row' | 'col';
const FIX_DECL: Record<Fix, string> = { none: '', row: 'grid-row: 1;', col: 'grid-column: 1;' };
const FIX_HTML = `<div class="grid">${[1, 2, 3, 4, 5, 6].map((n) => `<div class="item${n === 5 ? ' fix five' : ''}">${n}</div>`).join('')}</div>`;
const FIX_RESULT: Record<Fix, ReactNode> = {
  none: 'Alle Items kommen der Reihe nach dran.',
  row: 'Item 5 wird vor allen anderen platziert. Item 1 bekommt erst die nächste freie Zelle.',
  col: 'Item 5 wartet, bis es dran ist. Spalte 1 ist in Zeile 2 schon belegt, also geht es in Zeile 3 weiter. Dahinter bleiben Löcher.',
};

export function GridFixedLineDemo() {
  const [fix, setFix] = useState<Fix>('none');
  const [m, setM] = useState<Placement | null>(null);
  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(3, 64px);
  grid-auto-rows: 36px;
  gap: 6px;
}${fix === 'none' ? '' : `\n.five { ${FIX_DECL[fix]} }`}`;
  const onRender = useCallback((doc: Document) => setM(setIfChanged(measurePlacement(doc))), []);
  const show = (n: number) => {
    const p = m?.pos.find((x) => x.n === n);
    return p ? `Zeile ${p.row}, Spalte ${p.col}` : '…';
  };

  return (
    <MiniPlayground
      title="Wer kommt zuerst dran?"
      task="Gib Item 5 (pink) eine feste Zeile und danach eine feste Spalte."
      onReset={() => setFix('none')}
      controls={
        <Segmented
          label="Fest für Item 5"
          value={fix}
          options={[
            { value: 'none', label: 'nichts' },
            { value: 'row', label: 'Zeile 1' },
            { value: 'col', label: 'Spalte 1' },
          ]}
          onChange={setFix}
        />
      }
      result={FIX_RESULT[fix]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: sechs Items in drei Spalten" html={FIX_HTML} css={`${VISUAL_CSS}\n${css}`} minHeight={140} onRender={onRender} />
      <Facts
        items={[
          { label: 'Item 1 (gemessen)', value: show(1) },
          { label: 'Item 5 (gemessen)', value: show(5) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Item in seinem Bereich ---------- */

type Place = 'normal' | 'stretch' | 'center' | 'end' | 'start end' | 'end start';
const PLACE_OPTIONS = [
  { value: 'normal' as const, label: 'normal (Startwert)' },
  { value: 'stretch' as const, label: 'stretch' },
  { value: 'center' as const, label: 'center' },
  { value: 'end' as const, label: 'end' },
  { value: 'start end' as const, label: 'start end' },
  { value: 'end start' as const, label: 'end start' },
];
const PLACE_RESULT: Record<Place, string> = {
  normal: 'Die Text-Items sind gestreckt. Das Bild bleibt in natürlicher Größe oben links.',
  stretch: 'Jetzt wird auch das Bild gestreckt. Es ist verzerrt.',
  center: 'Ein Wert gilt für beide Achsen: Die Items sitzen in der Mitte.',
  end: 'Ein Wert gilt für beide Achsen: Die Items sitzen unten rechts.',
  'start end': 'Erst senkrecht, dann waagerecht: Die Items sitzen oben rechts.',
  'end start': 'Erst senkrecht, dann waagerecht: Die Items sitzen unten links.',
};
// Ein Quadrat, 40 × 40 als natürliche Größe. preserveAspectRatio='none' macht eine Verzerrung sichtbar.
const IMG_SRC =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40' preserveAspectRatio='none'%3E%3Crect width='40' height='40' fill='%23f59e0b'/%3E%3Ccircle cx='20' cy='20' r='14' fill='%23fff'/%3E%3C/svg%3E";
const PLACE_HTML = `<div class="grid"><div class="item">1</div><div class="item fix two">2</div><img src="${IMG_SRC}" alt="Bild">${[1, 2, 3]
  .map((c) => `<div class="area" style="grid-area:1/${c}/2/${c + 1}" aria-hidden="true"></div>`)
  .join('')}</div>`;

export function GridPlaceItemsDemo() {
  const [place, setPlace] = useState<Place>('normal');
  const [auto, setAuto] = useState(false);
  const [m, setM] = useState<{ two: string; img: string } | null>(null);
  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: 80px;
  gap: 8px;
  place-items: ${place};
}${auto ? '\n.two { margin: auto; }' : ''}`;

  const onRender = useCallback((doc: Document) => {
    const two = doc.querySelector('.two');
    const img = doc.querySelector('img');
    if (!two || !img) return;
    const measure = () => {
      const size = (el: Element) => {
        const b = el.getBoundingClientRect();
        return `${fmt(b.width)} × ${fmt(b.height)}px`;
      };
      setM(setIfChanged({ two: size(two), img: size(img) }));
    };
    if (!img.complete) img.addEventListener('load', measure, { once: true });
    measure();
  }, []);

  return (
    <MiniPlayground
      title="Item in seinem Bereich"
      task="Grün gestrichelt ist der Grid-Bereich. Probier die Werte durch und achte auf das Bild rechts."
      onReset={() => {
        setPlace('normal');
        setAuto(false);
      }}
      controls={
        <>
          <Select label="place-items" value={place} options={PLACE_OPTIONS} onChange={setPlace} />
          <Toggle label="margin: auto an Item 2 (pink)" checked={auto} onChange={setAuto} />
        </>
      }
      result={
        <>
          {PLACE_RESULT[place]}
          {auto && ' Item 2 steht immer in der Mitte, denn auto-Margins wirken zuerst.'}
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: zwei Text-Items und ein Bild" html={PLACE_HTML} css={`${VISUAL_CSS}\n.item{padding:6px 10px}\n${css}`} minHeight={100} onRender={onRender} />
      <Facts
        items={[
          { label: 'Item 2 (gemessen)', value: m?.two ?? '…' },
          { label: 'Bild (gemessen)', value: m?.img ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Spuren im Container ---------- */

type Content = 'normal' | 'start' | 'center' | 'end' | 'space-between' | 'space-evenly';
type Track = '48px' | 'auto' | '1fr';
const CONTENT_OPTIONS = (['normal', 'start', 'center', 'end', 'space-between', 'space-evenly'] as const).map((v) => ({ value: v, label: v }));
const CONTENT_HTML =
  '<div class="grid"><div class="item">1</div><div class="item">2</div><div class="item">3</div><div class="item span wide">4: span 2</div></div>';
const GAP = 8;

export function GridJustifyContentDemo() {
  const [jc, setJc] = useState<Content>('normal');
  const [track, setTrack] = useState<Track>('48px');
  const [m, setM] = useState<{ gap: number; wide: number; left: number; right: number } | null>(null);
  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(3, ${track});
  grid-auto-rows: 36px;
  gap: ${GAP}px;
  justify-content: ${jc};
}
.wide { grid-column: span 2; }`;

  const onRender = useCallback((doc: Document) => {
    const g = doc.querySelector('.grid')?.getBoundingClientRect();
    const [a, b, c, wide] = Array.from(doc.querySelectorAll('.item')).map((el) => el.getBoundingClientRect());
    if (!g || !wide) return;
    setM(setIfChanged({ gap: r1(b.left - a.right), wide: r1(wide.width), left: r1(a.left - g.left), right: r1(g.right - c.right) }));
  }, []);

  let result: ReactNode = null;
  if (m) {
    if (track === '1fr') result = 'Die fr-Spalten nehmen den ganzen Platz. justify-content hat nichts zu verteilen.';
    else if (track === 'auto' && jc === 'normal') result = 'normal wirkt wie stretch: Die auto-Spalten wachsen, bis kein Platz mehr frei ist.';
    else if (m.gap > GAP && !near(m.gap, GAP))
      result = 'Die Abstände zwischen den Spalten wachsen. Item 4 überspannt so einen Abstand und wird mit breiter.';
    else
      result = (
        <>
          Die Spalten bleiben zusammen. Frei sind links {px(m.left)} und rechts {px(m.right)}.
        </>
      );
  }

  return (
    <MiniPlayground
      title="Spalten im Container verteilen"
      task="Wähle space-between und achte auf Item 4. Nimm danach 1fr."
      onReset={() => {
        setJc('normal');
        setTrack('48px');
      }}
      controls={
        <>
          <Select label="justify-content" value={jc} options={CONTENT_OPTIONS} onChange={setJc} />
          <Segmented
            label="Breite der drei Spalten"
            value={track}
            options={[
              { value: '48px', label: '48px' },
              { value: 'auto', label: 'auto' },
              { value: '1fr', label: '1fr' },
            ]}
            onChange={setTrack}
          />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: drei Spalten, Item 4 ist zwei Spalten breit" html={CONTENT_HTML} css={`${VISUAL_CSS}\n.item{padding:0 8px;white-space:nowrap}.wide{font-size:13px}\n${css}`} minHeight={100} onRender={onRender} />
      <Facts
        items={[
          { label: `Abstand der Spalten (gap: ${GAP}px)`, value: m ? px(m.gap) : '…' },
          { label: 'Breite von Item 4', value: m ? px(m.wide) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
