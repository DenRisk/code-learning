'use client';

import { useCallback, useState } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Demo zur Lektion „Container Queries“: dieselbe Karte, einmal mit @media und einmal mit @container.
// Das iframe der Vorschau ist für @media das Fenster. Seine Breite bleibt gleich, nur der Container ändert sich.

type Query = 'media' | 'container';
const QUERY_OPTIONS = [
  { value: 'media' as const, label: '@media' },
  { value: 'container' as const, label: '@container' },
];

const HTML = `<div class="karten-platz">
  <article class="karte">
    <div class="bild"></div>
    <div>
      <h3>Sitzsack „Wolke“</h3>
      <p>Groß genug für zwei.</p>
    </div>
  </article>
</div>`;

// Nur Aussehen, steht nicht im angezeigten Code
const LOOK = `
body { padding: 8px; }
.karten-platz { max-width: 100%; outline: 2px dashed #a8326b; outline-offset: 2px; }
.karte { padding: 10px; background: #fbf3f1; }
.bild { height: 48px; border-radius: 8px; background: linear-gradient(135deg, #6b2a8c, #d6186f 60%, #ff8a5b); }
h3 { margin: 0; font-size: 16px; line-height: 1.25; }
p { margin: 4px 0 0; font-size: 14px; line-height: 1.4; }`;

interface Measured {
  win: number;
  box: number;
  columns: number;
}

export function ContainerQueryCardDemo() {
  const [query, setQuery] = useState<Query>('media');
  const [width, setWidth] = useState(280);
  const [m, setM] = useState<Measured | null>(null);

  const css = `.karten-platz {
  width: ${width}px;${query === 'container' ? '\n  container-type: inline-size;' : ''}
}

.karte {
  display: grid;
  gap: 10px;
}

@${query} (min-width: 230px) {
  .karte {
    grid-template-columns: 80px 1fr;
  }
}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const box = doc.querySelector('.karten-platz');
    const card = doc.querySelector('.karte');
    if (!win || !box || !card) return;
    setM({
      win: win.innerWidth,
      box: Math.round(box.getBoundingClientRect().width),
      columns: win.getComputedStyle(card).gridTemplateColumns.split(' ').length,
    });
  }, []);

  // Am sehr schmalen Handy begrenzt max-width den Container. Deshalb zählt die gemessene Breite, nicht der Regler.
  const narrow = (m?.box ?? width) < 230;
  return (
    <MiniPlayground
      title="Fenster oder Container?"
      task="Mach den Container schmal. Wechsle dann zu @container."
      onReset={() => {
        setQuery('media');
        setWidth(280);
      }}
      controls={
        <>
          <Segmented label="Die Karte fragt mit" value={query} options={QUERY_OPTIONS} onChange={setQuery} />
          <Slider label="Breite des Containers (gestrichelt)" value={width} min={180} max={280} step={10} unit=" px" onChange={setWidth} />
        </>
      }
      result={
        query === 'media'
          ? narrow
            ? 'Das Fenster ist breit genug, also bleibt es bei zwei Spalten. Für den Text ist kaum Platz.'
            : 'Zwei Spalten. Die Karte kennt aber nur die Breite des Fensters.'
          : narrow
            ? 'Der Container ist schmaler als 230 px. Das Bild steht über dem Text.'
            : 'Der Container ist mindestens 230 px breit. Das Bild steht neben dem Text.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Produktkarte in einem Container" html={HTML} css={css + LOOK} minHeight={136} onRender={onRender} />
      <Facts
        items={[
          { label: 'Fenster (die Vorschau)', value: m ? `${m.win} px` : '…' },
          { label: 'Spalten der Karte', value: m?.columns ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}
