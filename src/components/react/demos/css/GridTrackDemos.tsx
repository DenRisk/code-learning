'use client';

import { useState } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „fr, minmax() und repeat()“.
// Alle Breiten liest der Browser aus: getComputedStyle(grid).gridTemplateColumns.

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const near = (a: number, b: number) => Math.abs(a - b) < 1;

// Nur Darstellung, steht nicht im gezeigten Code. Die gemessene Breite steht als data-w am Item.
// Sie ist absolut positioniert und verändert deshalb die Mindestbreite der Spalte nicht.
const VISUAL_CSS = `body{padding:14px 12px}
.grid{outline:2px dashed #7a6a83;outline-offset:3px}
.item{position:relative;box-sizing:border-box;min-height:58px;padding-bottom:26px;color:#1e1226;font-size:14px;line-height:1.4}
.item::after{content:attr(data-w);position:absolute;left:0;right:0;bottom:4px;text-align:center;font:700 12px/1.3 ui-monospace,monospace;white-space:nowrap}
.item:nth-child(3n+1){background:#bfe0ff}
.item:nth-child(3n+2){background:#fde7c8}
.item:nth-child(3n){background:#d7f0dc}`;

interface Tracks {
  /** Breite des Grid-Containers */
  cont: number;
  tracks: number[];
}

/** Liest die Spalten aus und schreibt jede Breite an ihr Item */
function measure(doc: Document): Tracks | null {
  const grid = doc.querySelector<HTMLElement>('.grid');
  const win = doc.defaultView;
  if (!grid || !win) return null;
  const tracks = win.getComputedStyle(grid).gridTemplateColumns.split(/\s+/).map(parseFloat);
  if (!tracks.every(Number.isFinite)) return null;
  grid.querySelectorAll('.item').forEach((el, i) => el.setAttribute('data-w', `${fmt(tracks[i])}px`));
  return { cont: grid.getBoundingClientRect().width, tracks };
}

/* ---------- 1. Restplatz ---------- */

export function GridFrDemo() {
  const [first, setFirst] = useState(80);
  const [gap, setGap] = useState(8);
  const [m, setM] = useState<Tracks | null>(null);
  const css = `.grid {
  display: grid;
  grid-template-columns: ${first}px 1fr 2fr;
  gap: ${gap}px;
}`;
  const rest = m ? m.cont - m.tracks[0] - 2 * gap : 0;

  return (
    <MiniPlayground
      title="Den Restplatz verteilen"
      task="Mach die feste Spalte breiter. Wer gibt den Platz ab, und in welchem Verhältnis?"
      onReset={() => {
        setFirst(80);
        setGap(8);
      }}
      controls={
        <>
          <Slider label="Breite der ersten Spalte" value={first} min={40} max={140} step={10} unit="px" onChange={setFirst} />
          <Slider label="gap" value={gap} min={0} max={24} step={4} unit="px" onChange={setGap} />
        </>
      }
      result={
        m ? (
          <>
            Restplatz: {fmt(m.cont)} − {first} − 2 × {gap} = <strong>{fmt(rest)}px</strong>
            <br />
            <code>1fr</code> = {fmt(rest)} ÷ 3 = <strong>{fmt(rest / 3)}px</strong>
          </>
        ) : (
          'Wird gemessen, sobald die Vorschau geladen ist.'
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Grid mit den Spalten fest, 1fr und 2fr"
        html={`<div class="grid">${['fest', '1fr', '2fr'].map((t) => `<div class="item">${t}</div>`).join('')}</div>`}
        css={`${VISUAL_CSS}\n.item{padding-top:6px;text-align:center}\n${css}`}
        minHeight={86}
        onRender={(doc) => setM(measure(doc))}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Prozent und gap ---------- */

export function GridPercentGapDemo() {
  const [unit, setUnit] = useState<'25%' | '1fr'>('25%');
  const [gap, setGap] = useState(16);
  const [m, setM] = useState<Tracks | null>(null);
  const css = `.grid {
  display: grid;
  width: 200px;
  grid-template-columns: repeat(4, ${unit});
  gap: ${gap}px;
}`;
  const over = m ? m.tracks.reduce((a, b) => a + b, 3 * gap) - m.cont : 0;

  return (
    <MiniPlayground
      title="Warum läuft das Grid über?"
      task="Der gestrichelte Rahmen ist der Container. Bring alle vier Spalten hinein."
      onReset={() => {
        setUnit('25%');
        setGap(16);
      }}
      controls={
        <>
          <Segmented
            label="grid-template-columns"
            value={unit}
            options={[
              { value: '25%', label: 'repeat(4, 25%)' },
              { value: '1fr', label: 'repeat(4, 1fr)' },
            ]}
            onChange={setUnit}
          />
          <Slider label="gap" value={gap} min={0} max={24} step={4} unit="px" onChange={setGap} />
        </>
      }
      result={
        unit === '1fr' ? (
          <>
            <code>fr</code> verteilt nur, was nach den Gaps übrig ist. Die Spalten werden schmaler, nichts ragt heraus.
          </>
        ) : over > 0.5 ? (
          <>
            4 × 25% sind schon {m ? fmt(m.cont) : 200}px. Dazu kommen 3 × {gap}px <code>gap</code>. Das Grid ragt <strong>{fmt(over)}px</strong>{' '}
            heraus.
          </>
        ) : (
          <>
            Ohne <code>gap</code> passen 4 × 25% genau in den Container.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Grid mit vier Spalten"
        html={`<div class="grid">${`<div class="item"></div>`.repeat(4)}</div>`}
        css={`${VISUAL_CSS}\n${css}`}
        minHeight={86}
        onRender={(doc) => setM(measure(doc))}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. auto und fit-content() neben 1fr ---------- */

type AutoTrack = 'auto' | 'fit-content(120px)' | 'min-content';
const AUTO_OPTIONS: { value: AutoTrack; label: string }[] = [
  { value: 'auto', label: 'auto' },
  { value: 'fit-content(120px)', label: 'fit-content(120px)' },
  { value: 'min-content', label: 'min-content' },
];

export function GridAutoTrackDemo() {
  const [track, setTrack] = useState<AutoTrack>('auto');
  const [content, setContent] = useState<'kurz' | 'satz'>('kurz');
  const [m, setM] = useState<Tracks | null>(null);
  const css = `.grid {
  display: grid;
  max-width: 320px;
  grid-template-columns: ${track} 1fr;
  gap: 8px;
}

.item {
  padding: 6px;
}`;
  const [a, b] = m ? m.tracks.map((t) => `${fmt(t)}px`) : ['…', '…'];
  const long = content === 'satz';

  return (
    <MiniPlayground
      title="Wie viel bleibt für 1fr?"
      task="Gib der ersten Spalte einen langen Satz und vergleiche die Größen."
      onReset={() => {
        setTrack('auto');
        setContent('kurz');
      }}
      controls={
        <>
          <Select label="Größe der ersten Spalte" value={track} options={AUTO_OPTIONS} onChange={setTrack} />
          <Segmented
            label="Inhalt der ersten Spalte"
            value={content}
            options={[
              { value: 'kurz', label: 'Kurz' },
              { value: 'satz', label: 'Langer Satz' },
            ]}
            onChange={setContent}
          />
        </>
      }
      result={
        track === 'min-content' ? (
          <>Die erste Spalte ist so breit wie ihr längstes Wort: {a}.</>
        ) : !long ? (
          <>
            Die erste Spalte ist so breit wie ihr Inhalt: {a}. <code>1fr</code> bekommt den Rest.
          </>
        ) : track === 'auto' ? (
          <>
            <code>auto</code> wächst mit dem Text, bevor <code>1fr</code> an der Reihe ist. Für <code>1fr</code> bleiben {b}.
          </>
        ) : (
          <>Die erste Spalte wächst nur bis {a}. Danach bricht der Text um.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Grid mit zwei Spalten"
        html={`<div class="grid"><div class="item">${long ? 'Ein langer Satz, der umbricht, sobald der Platz knapp wird' : 'Kurz'}</div><div class="item">Zweite</div></div>`}
        css={`${css}\n${VISUAL_CSS}`}
        minHeight={106}
        onRender={(doc) => setM(measure(doc))}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Die 1fr-Falle ---------- */

type Fix = 'none' | 'min0' | 'anywhere';
const FIX_OPTIONS: { value: Fix; label: string }[] = [
  { value: 'none', label: 'nichts' },
  { value: 'min0', label: 'min-width: 0' },
  { value: 'anywhere', label: 'overflow-wrap: anywhere' },
];
const FIX_CSS: Record<Fix, string> = { none: '', min0: '\n  min-width: 0;', anywhere: '\n  overflow-wrap: anywhere;' };

// Bild mit fester Größe als Data-URL, damit nichts nachgeladen wird
const IMG_SRC = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="130" height="34" viewBox="0 0 130 34"><rect width="130" height="34" fill="#e8b36b"/><path d="M0 34 40 12l22 14 18-9 50 17z" fill="#8a5a1c"/></svg>',
)}`;

export function GridFrTrapDemo() {
  const [track, setTrack] = useState<'1fr' | 'minmax(0, 1fr)'>('1fr');
  const [fix, setFix] = useState<Fix>('none');
  const [content, setContent] = useState<'wort' | 'bild'>('wort');
  const [m, setM] = useState<(Tracks & { spill: number }) | null>(null);
  const css = `.grid {
  display: grid;
  max-width: 320px;
  grid-template-columns: repeat(3, ${track});
  gap: 8px;
}

.item {
  padding: 6px;${FIX_CSS[fix]}
}`;
  const thing = content === 'wort' ? 'Das Wort' : 'Das Bild';
  const equal = !!m && m.tracks.every((t) => near(t, m.tracks[0]));
  const share = m ? (m.cont - 16) / 3 : 0;

  return (
    <MiniPlayground
      title="Drei Spalten, alle 1fr"
      task="Mach alle drei Spalten gleich breit. Achte darauf, was dann mit dem Inhalt passiert."
      onReset={() => {
        setTrack('1fr');
        setFix('none');
        setContent('wort');
      }}
      controls={
        <>
          <Segmented
            label="Größe jeder Spalte"
            value={track}
            options={[
              { value: '1fr', label: '1fr' },
              { value: 'minmax(0, 1fr)', label: 'minmax(0, 1fr)' },
            ]}
            onChange={setTrack}
          />
          <Select label="Am Item" value={fix} options={FIX_OPTIONS} onChange={setFix} />
          <Segmented
            label="Inhalt in der Mitte"
            value={content}
            options={[
              { value: 'wort', label: 'Langes Wort' },
              { value: 'bild', label: 'Breites Bild' },
            ]}
            onChange={setContent}
          />
        </>
      }
      result={
        !m ? (
          'Wird gemessen, sobald die Vorschau geladen ist.'
        ) : !equal ? (
          <>
            Der Anteil wäre {fmt(share)}px. {thing} braucht mehr, deshalb ist die Mitte {fmt(m.tracks[1])}px breit.
          </>
        ) : m.spill > 1 ? (
          <>
            Alle Spalten sind gleich breit. {thing} ragt {fmt(m.spill)}px aus seiner Spalte.
          </>
        ) : (
          'Alle Spalten sind gleich breit, und das Wort bricht um.'
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Grid mit drei Spalten"
        html={`<div class="grid"><div class="item">Kurz</div><div class="item mid">${
          content === 'wort' ? 'Donaudampfschiff' : `<img src="${IMG_SRC}" width="130" height="34" alt="Bild, 130px breit">`
        }</div><div class="item last">Kurz</div></div>`}
        css={`${css}\n${VISUAL_CSS}\n.mid{z-index:1}\n.last{text-align:right}\nimg{display:block}`}
        minHeight={100}
        onRender={(doc) => {
          const t = measure(doc);
          const mid = doc.querySelector('.mid');
          if (!t || !mid) return;
          const range = doc.createRange();
          range.selectNodeContents(mid);
          setM({ ...t, spill: range.getBoundingClientRect().right - mid.getBoundingClientRect().right });
        }}
      />
    </MiniPlayground>
  );
}
