'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/auto-fit.css';

type MinOpt = '80' | '120' | '160' | '200';
type MaxOpt = '1fr' | '150px' | '240px';
type Justify = 'normal' | 'center';
type Kind = 'fill' | 'fit';

const START = {
  width: 230,
  items: 1,
  min: '80' as MinOpt,
  gap: 8,
  max: '1fr' as MaxOpt,
  clampMin: false,
  justify: 'normal' as Justify,
};
type State = typeof START;

// Nur zur Darstellung, steht nicht im gezeigten Code.
// .track sind absolut positionierte Hilfsboxen, eine pro gemessener Spur. Absolut positionierte Kinder
// sind keine In-flow-Items: Sie belegen keine Spur und verhindern das Kollabieren nicht.
const VISUAL_CSS = `.compare{display:flex;flex-wrap:wrap;gap:16px 24px;align-items:flex-start}
.panel{flex:0 1 auto;min-width:0;max-width:100%}
.label{margin:0 0 4px;font:700 14px/1.3 ui-monospace,monospace;color:#1e1226}
.scroll{box-sizing:border-box;max-width:100%;overflow-x:auto;padding:4px}
.scroll:focus-visible{outline:2px solid #d6186f;outline-offset:0}
.grid{position:relative;isolation:isolate;max-width:100%;outline:2px dashed #5b4a63;outline-offset:2px}
.item{z-index:1;box-sizing:border-box;min-height:44px;display:grid;place-items:center;border:2px solid #4f8fcf;border-radius:4px;background:#bfe0ff;color:#1e1226;font:700 15px/1 ui-monospace,monospace}
.track{position:absolute;inset:0;z-index:0;background:#f4eff7;outline:1px dashed #9a86a6;outline-offset:-1px}
.track.empty{background:repeating-linear-gradient(135deg,#fbe3ee 0 6px,#fff 6px 12px);outline-color:#c21366}
.track.collapsed{right:auto;width:0;background:none;outline:0;box-shadow:0 0 0 1.5px #c21366}`;

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

interface GridM {
  /** Aufgelöster Wert von grid-template-columns */
  raw: string;
  cols: number[];
  /** Breite der Content Box (kein Padding, kein Border) */
  w: number;
  gap: number;
  /** Spalten, in denen mindestens ein Item steht */
  occupied: number;
  /** Spuren mit 0px */
  zero: number;
  itemW: number;
  rows: number;
  /** Abstand des ersten Items vom linken Rand der Content Box */
  offset: number;
  overRight: number;
  overLeft: number;
  /** Rechte Kante des am weitesten rechts stehenden Items, relativ zur Content Box (auf 0,1px gerundet) */
  usedEnd: number;
}

interface Measured {
  fill: GridM;
  fit: GridM;
}

interface Expected {
  /** Anzahl Wiederholungen laut Spezifikation */
  n: number;
  /** Spurgröße, mit der gezählt wird */
  count: number;
  /** min-Wert in px nach Auflösen von min(100%, …) */
  minPx: number;
  /** fester max-Wert in px oder null bei 1fr */
  maxPx: number | null;
  /** belegte (nicht kollabierte) Spuren */
  used: number;
  collapsed: number;
  empty: number;
  track: number;
  offset: number | null;
  over: number;
}

/** Rechnet nach CSS Grid 2, 7.2.3.2 (Repeat-to-fill) und dem Verteilen des freien Platzes nach. */
function expect(s: State, kind: Kind, w: number, gap: number): Expected {
  const min = Number(s.min);
  const minPx = s.clampMin ? Math.min(w, min) : min;
  const maxPx = s.max === '1fr' ? null : parseInt(s.max, 10);
  // Zum Zählen: max, wenn definit (vom min nach unten begrenzt), sonst min
  const count = maxPx === null ? minPx : Math.max(maxPx, minPx);
  const n = Math.max(1, Math.floor((w + gap) / (count + gap) + 1e-6));
  const filled = Math.min(s.items, n);
  const used = kind === 'fit' ? filled : n;
  let track: number;
  if (maxPx === null) track = Math.max(minPx, (w - (used - 1) * gap) / used);
  else track = n === 1 ? Math.max(minPx, Math.min(count, w)) : count;
  const total = used * track + (used - 1) * gap;
  const free = w - total;
  return {
    n,
    count,
    minPx,
    maxPx,
    used,
    collapsed: kind === 'fit' ? n - filled : 0,
    empty: n - filled,
    track,
    offset: free < -0.5 ? null : s.justify === 'center' ? free / 2 : 0,
    over: Math.max(0, -free),
  };
}

function measureGrid(g: HTMLElement): GridM {
  const win = g.ownerDocument.defaultView!;
  const cs = win.getComputedStyle(g);
  const raw = cs.gridTemplateColumns;
  const cols = raw
    .split(/\s+/)
    .map((v) => parseFloat(v))
    .filter((v) => Number.isFinite(v));
  const r = g.getBoundingClientRect();
  const left = r.left + g.clientLeft;
  const w = r.width - g.clientLeft * 2;
  const items = [...g.querySelectorAll<HTMLElement>('.item')].map((i) => i.getBoundingClientRect());
  const lefts = new Set(items.map((i) => Math.round(i.left)));
  const tops = new Set(items.map((i) => Math.round(i.top)));
  const maxRight = Math.max(...items.map((i) => i.right));
  const minLeft = Math.min(...items.map((i) => i.left));
  return {
    raw,
    cols,
    w,
    gap: parseFloat(cs.columnGap) || 0,
    occupied: lefts.size,
    zero: cols.filter((c) => c < 0.01).length,
    itemW: items[0]?.width ?? 0,
    rows: tops.size,
    offset: items[0] ? items[0].left - left : 0,
    overRight: Math.max(0, maxRight - (left + w)),
    overLeft: Math.max(0, left - minLeft),
    usedEnd: Math.round((maxRight - left) * 10) / 10,
  };
}

/** Playground: auto-fill und auto-fit nebeneinander, gleiche Items, gleiche Spurdefinition. Der Browser misst live. */
export default function AutoFitPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const minExpr = s.clampMin ? `min(100%, ${s.min}px)` : `${s.min}px`;
  const track = `minmax(${minExpr}, ${s.max})`;

  const css = `.grid {
  display: grid;
  gap: ${s.gap}px;
  width: ${s.width}px;${s.justify === 'center' ? '\n  justify-content: center;' : ''}
}
.fill {
  grid-template-columns: repeat(auto-fill, ${track});
}
.fit {
  grid-template-columns: repeat(auto-fit, ${track});
}`;

  const itemsHtml = Array.from({ length: s.items }, (_, i) => `<div class="item">${i + 1}</div>`).join('');
  // Hilfsboxen für die gemessenen Spuren (erst nach der ersten Messung)
  // Kollabierte Spuren (0px) bekommen eine gemeinsame rote Linie hinter dem letzten Item. Über Grid-Linien
  // platziert, landete ein absolut positioniertes Element dort in Chromium einen Gap weiter rechts.
  const tracksHtml = (kind: Kind) => {
    if (!m) return '';
    const g = m[kind];
    const boxes = g.cols
      .map((c, i) =>
        c < 0.01
          ? ''
          : `<div class="track${i + 1 > s.items ? ' empty' : ''}" style="grid-column:${i + 1} / ${i + 2}" aria-hidden="true"></div>`,
      )
      .join('');
    return g.zero > 0 ? `${boxes}<div class="track collapsed" style="left:${g.usedEnd}px" aria-hidden="true"></div>` : boxes;
  };
  const panel = (kind: Kind) =>
    `<div class="panel"><p class="label">auto-${kind}</p><div class="scroll" tabindex="0" role="region" aria-label="Raster mit auto-${kind}"><div class="grid ${kind}">${itemsHtml}${tracksHtml(kind)}</div></div></div>`;
  const html = `<div class="compare">${panel('fill')}${panel('fit')}</div>`;

  const shownItems = Array.from({ length: s.items }, (_, i) => `  <div class="item">${i + 1}</div>`).join('\n');
  const shownHtml = `<div class="grid fill">\n${shownItems}\n</div>\n<div class="grid fit">\n${shownItems}\n</div>`;

  const onRender = useCallback((doc: Document) => {
    const fill = doc.querySelector<HTMLElement>('.grid.fill');
    const fit = doc.querySelector<HTMLElement>('.grid.fit');
    if (!fill || !fit) return;
    setM({ fill: measureGrid(fill), fit: measureGrid(fit) });
  }, []);

  const eFill = m ? expect(s, 'fill', m.fill.w, m.fill.gap) : null;
  const eFit = m ? expect(s, 'fit', m.fit.w, m.fit.gap) : null;
  const capped = m ? m.fill.w < s.width - 0.5 : false;
  const over = m ? Math.max(m.fill.overRight + m.fill.overLeft, m.fit.overRight + m.fit.overLeft) : 0;

  const computed: ComputedValue[] =
    m && eFill && eFit
      ? [
          {
            label: 'Breite des Containers',
            value: `${fmt(m.fill.w)}px`,
            hint: capped ? `Content Box, von der Vorschau begrenzt (eingestellt: ${s.width}px)` : 'Content Box des Grid-Containers',
          },
          {
            label: 'Spuren bei auto-fill',
            value: String(m.fill.cols.length),
            hint: `davon ${m.fill.cols.length - m.fill.occupied} leer · gerechnet: ${eFill.n}`,
          },
          {
            label: 'Spuren bei auto-fit',
            value: String(m.fit.cols.length),
            hint: `davon ${m.fit.zero} kollabiert (0px) · gerechnet: ${eFit.n}, ${eFit.collapsed} kollabiert`,
          },
          {
            label: 'Item-Breite',
            value: `${fmt(m.fill.itemW)} / ${fmt(m.fit.itemW)}px`,
            hint: 'auto-fill / auto-fit, getBoundingClientRect()',
          },
          { label: 'Zeilen', value: `${m.fill.rows} / ${m.fit.rows}`, hint: 'auto-fill / auto-fit' },
          { label: 'gridTemplateColumns (auto-fill)', value: m.fill.raw, hint: 'getComputedStyle: jede Spur einzeln in px' },
          { label: 'gridTemplateColumns (auto-fit)', value: m.fit.raw, hint: 'kollabierte Spuren erscheinen als 0px' },
          ...(over > 0.5 ? [{ label: 'Überlauf', value: `${fmt(over)}px`, hint: 'so weit ragen die Spuren aus dem Container' }] : []),
        ]
      : [];

  return (
    <Playground
      title="auto-fit oder auto-fill?"
      task={
        <p>
          Beide Raster haben dieselben Items und dieselbe Spurdefinition. Links steht <code>auto-fill</code>, rechts{' '}
          <code>auto-fit</code>. Starte mit wenigen Items: Wo sind die leeren Spuren? Erhöhe dann die Anzahl, bis beide gleich
          aussehen. Stell danach <code>max</code> auf einen festen Wert und zieh den Container so schmal, dass nur noch eine Spalte
          passt.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Slider label="Breite des Containers" value={s.width} min={100} max={480} step={10} unit="px" onChange={set('width')} />
          <Slider label="Anzahl Items" value={s.items} min={1} max={10} onChange={set('items')} />
          <Segmented
            label="min in minmax()"
            value={s.min}
            options={[
              { value: '80', label: '80px' },
              { value: '120', label: '120px' },
              { value: '160', label: '160px' },
              { value: '200', label: '200px' },
            ]}
            onChange={set('min')}
          />
          <Segmented
            label="max in minmax()"
            value={s.max}
            options={[
              { value: '1fr', label: '1fr' },
              { value: '150px', label: '150px' },
              { value: '240px', label: '240px' },
            ]}
            onChange={set('max')}
          />
          <Slider label="gap" value={s.gap} min={0} max={32} step={4} unit="px" onChange={set('gap')} />
          <Toggle
            label="min(100%, …) als Minimum"
            hint="verhindert Überlauf, wenn der Container schmaler als das Minimum ist"
            checked={s.clampMin}
            onChange={set('clampMin')}
          />
          <Segmented
            label="justify-content"
            value={s.justify}
            options={[
              { value: 'normal', label: 'normal' },
              { value: 'center', label: 'center' },
            ]}
            onChange={set('justify')}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: auto-fill und auto-fit im Vergleich" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={150} onRender={onRender} />}
      computed={computed}
      result={m && eFill && eFit ? <Explain s={s} m={m} eFill={eFill} eFit={eFit} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Spuren, Breiten und Überlauf misst dein Browser live (<code>getComputedStyle(grid).gridTemplateColumns</code>,{' '}
          <code>getBoundingClientRect</code>). Die erwartete Anzahl rechnet die Seite selbst nach der Regel aus CSS Grid 2,
          Abschnitt 7.2.3.2, und vergleicht sie mit der Messung. Die gestrichelten Hintergrundboxen markieren die gemessenen Spuren,
          gestreift sind leere Spuren, eine rote Linie ist eine kollabierte Spur. Sie sind absolut positioniert und zählen deshalb
          nicht als Items. Farben, Rahmen und <code>max-width: 100%</code> für schmale Vorschauen dienen nur der Darstellung.
        </>
      }
    />
  );
}

/** Erklärt das Ergebnis. Zahlen stammen aus der Messung, die Rechnung aus expect(). */
function Explain({ s, m, eFill, eFit }: { s: State; m: Measured; eFill: Expected; eFit: Expected }) {
  const parts: ReactNode[] = [];
  const w = m.fill.w;
  const gap = m.fill.gap;
  const n = m.fill.cols.length;
  const min = Number(s.min);
  const fixedMax = eFill.maxPx !== null;

  // 1. Zählen
  const countWhy = fixedMax ? (
    eFill.maxPx! < min ? (
      <>
        Das feste max ({eFill.maxPx}px) ist kleiner als min ({min}px). Es wird auf min angehoben, gezählt wird mit {eFill.count}px.
      </>
    ) : (
      <>
        Das max ({eFill.maxPx}px) ist fest, also <strong>definit</strong>: Gezählt wird mit dem max, {eFill.count}px.
      </>
    )
  ) : (
    <>
      Das max (<code>1fr</code>) ist flexibel, also nicht definit: Gezählt wird mit dem min
      {s.clampMin ? (
        <>
          , <code>min(100%, {min}px)</code> = {fmt(eFill.minPx)}px
        </>
      ) : (
        <>, {min}px</>
      )}
      .
    </>
  );
  const ratio = (w + gap) / (eFill.count + gap);
  parts.push(
    <p key="count">
      1. <strong>Wie viele Spuren?</strong> {countWhy} Gesucht ist das größte n mit n · {fmt(eFill.count)} + (n − 1) · {gap} ≤{' '}
      {fmt(w)}.
      <br />
      <span className="af-calc">
        ⌊({fmt(w)} + {gap}) / ({fmt(eFill.count)} + {gap})⌋ = ⌊{fmt(ratio)}⌋ = {Math.floor(ratio + 1e-6)}
      </span>
      {ratio < 1 ? (
        <>
          {' '}
          → Schon eine Spur ist zu breit. Laut Spezifikation gibt es dann trotzdem <strong>1</strong> Wiederholung.
        </>
      ) : (
        <>
          {' '}
          → <strong>{eFill.n}</strong> Spur{eFill.n === 1 ? '' : 'en'}, bei beiden Schlüsselwörtern.
        </>
      )}
    </p>,
  );

  // 2. Unterschied
  const filled = Math.min(s.items, n);
  if (s.items < n) {
    parts.push(
      <p key="diff">
        2. <strong>Nur {s.items} Item{s.items === 1 ? '' : 's'} für {n} Spuren.</strong> Bei <code>auto-fill</code>{' '}
        {n - filled === 1 ? 'bleibt 1 Spur leer stehen und nimmt' : `bleiben ${n - filled} Spuren leer stehen und nehmen`} weiter
        Platz ein (gestreift). Bei{' '}
        <code>auto-fit</code> kollabieren die leeren Spuren auf 0px, die Gaps daneben verschwinden mit (rote Linie).
        {fixedMax ? (
          <>
            {' '}
            Weil das max fest ist, wachsen die belegten Spuren trotzdem nicht über {fmt(eFill.count)}px hinaus: Die Items sind in
            beiden Rastern {fmt(m.fill.itemW)}px breit. Der Unterschied ist{' '}
            {s.justify === 'center' ? (
              <>
                nur an der Position sichtbar: Mit <code>justify-content: center</code> zentriert <code>auto-fill</code> alle{' '}
                {n} Spuren (erstes Item bei {fmt(m.fill.offset)}px), <code>auto-fit</code> nur die belegten (erstes Item bei{' '}
                {fmt(m.fit.offset)}px).
              </>
            ) : (
              <>
                unsichtbar. Stell <code>justify-content</code> auf <code>center</code>, dann siehst du ihn wieder.
              </>
            )}
          </>
        ) : (
          <>
            {' '}
            Mit <code>1fr</code> als max teilen sich die belegten Spuren den frei gewordenen Platz: Die Items sind bei{' '}
            <code>auto-fit</code> {fmt(m.fit.itemW)}px breit statt {fmt(m.fill.itemW)}px.
          </>
        )}
      </p>,
    );
  } else {
    parts.push(
      <p key="same">
        2. <strong>{s.items} Item{s.items === 1 ? '' : 's'} für {n} Spur{n === 1 ? '' : 'en'}:</strong> Die erste Zeile ist voll, keine Spur ist leer. Bei{' '}
        <code>auto-fit</code> gibt es also nichts zu kollabieren. Beide Raster sehen gleich aus, die Items sind{' '}
        {fmt(m.fill.itemW)}px breit. Der Unterschied zeigt sich nur, solange weniger Items als Spuren da sind.
      </p>,
    );
  }

  // 3. Überlauf
  const over = Math.max(m.fill.overRight + m.fill.overLeft, m.fit.overRight + m.fit.overLeft);
  if (over > 0.5) {
    parts.push(
      <p key="over">
        3. <strong>Überlauf:</strong> Das Minimum ({fmt(eFill.minPx)}px) ist breiter als der Container ({fmt(w)}px). Die eine
        Spur wird trotzdem nicht schmaler als ihr min und ragt {fmt(over)}px heraus
        {m.fill.overLeft > 0.5 ? ' (mit justify-content: center auf beiden Seiten)' : ''}. Abhilfe:{' '}
        <code>min(100%, {min}px)</code> als Minimum.
      </p>,
    );
  } else if (s.clampMin && min > w + 0.5) {
    parts.push(
      <p key="clamp">
        3. <code>min(100%, {min}px)</code> löst zu {fmt(eFill.minPx)}px auf, weil der Container schmaler ist als {min}px. Die eine
        Spur passt genau hinein, nichts läuft über.
      </p>,
    );
  }

  // Abgleich Rechnung / Messung
  const problems: string[] = [];
  const check = (kind: Kind, g: GridM, e: Expected) => {
    if (g.cols.length !== e.n) problems.push(`auto-${kind}: ${g.cols.length} Spuren gemessen, ${e.n} gerechnet`);
    if (kind === 'fit' && g.zero !== e.collapsed) problems.push(`auto-fit: ${g.zero} kollabierte Spuren gemessen, ${e.collapsed} gerechnet`);
    if (!near(g.itemW, e.track)) problems.push(`auto-${kind}: Item-Breite ${fmt(g.itemW)}px gemessen, ${fmt(e.track)}px gerechnet`);
    if (e.offset !== null && !near(g.offset, e.offset)) problems.push(`auto-${kind}: erstes Item bei ${fmt(g.offset)}px gemessen, ${fmt(e.offset)}px gerechnet`);
    if (!near(g.overRight + g.overLeft, e.over)) problems.push(`auto-${kind}: Überlauf ${fmt(g.overRight + g.overLeft)}px gemessen, ${fmt(e.over)}px gerechnet`);
  };
  check('fill', m.fill, eFill);
  check('fit', m.fit, eFit);
  parts.push(
    problems.length === 0 ? (
      <p key="ok" className="af-check">
        Rechnung und Messung stimmen überein: Spuren, kollabierte Spuren, Item-Breiten und Überlauf.
      </p>
    ) : (
      <div key="bad" className="af-check" data-kind="bad">
        <p>Die Messung weicht von der Rechnung ab:</p>
        <ul>
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    ),
  );
  return <>{parts}</>;
}
