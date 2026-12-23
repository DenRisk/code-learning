'use client';

import { useEffect, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-canonical-open-graph.css';

// Link-Vorschau aus den Tags im HTML (html/canonical-open-graph).
// Drei feste Quelltexte. DOMParser liest sie, führt aber keine Skripte aus und lädt nichts,
// also wie ein Crawler ohne JavaScript. Die Karte selbst ist nachgebaut, das Bild ein eigenes SVG.

type Kind = 'title' | 'og' | 'js';

const SOURCE: Record<Kind, string> = {
  title: '<head><title>Laufschuh Luna | Beispielshop</title></head>',
  og: `<head>
    <title>Laufschuh Luna | Beispielshop</title>
    <meta property="og:title" content="Laufschuh Luna">
    <meta property="og:description" content="Leicht und gut gedämpft.">
    <meta property="og:image" content="https://example.com/bilder/luna.jpg">
  </head>`,
  js: `<head><title>Beispielshop</title></head>
  <body><div id="root"></div><script type="module" src="/main.js"></script></body>`,
};

const RESULT: Record<Kind, string> = {
  title: 'Diese Karte hat nur den title. Ob ein Dienst mehr errät, entscheidet er selbst.',
  og: 'Drei Tags füllen die Karte: og:title, og:description und og:image.',
  js: 'main.js würde die Tags einfügen. Dieser Crawler führt es nicht aus.',
};

interface Card {
  title: string;
  desc: string;
  image: boolean;
}

function readCard(html: string): Card {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const og = (name: string) => doc.querySelector(`meta[property="og:${name}"]`)?.getAttribute('content') ?? '';
  return { title: og('title') || doc.title, desc: og('description'), image: og('image') !== '' };
}

const START: Card = { title: 'Laufschuh Luna | Beispielshop', desc: '', image: false };

export default function LinkPreviewPlayground() {
  const [kind, setKind] = useState<Kind>('title');
  const [card, setCard] = useState<Card>(START);

  // DOMParser gibt es nur im Browser, nicht beim Vorrendern
  useEffect(() => setCard(readCard(SOURCE[kind])), [kind]);

  return (
    <Playground
      title="Die Karte im Chat"
      task="Was steht im HTML, das der Server schickt?"
      controls={
        <Segmented
          label="Tags für die Vorschau"
          value={kind}
          options={[
            { value: 'title', label: 'nur title' },
            { value: 'og', label: 'Open Graph' },
            { value: 'js', label: 'per JS' },
          ]}
          onChange={setKind}
        />
      }
      previewLabel="Nachgebaute Karte"
      preview={
        <div className="cano-stage cano-card">
          <div className="cano-thumb">
            {card.image ? (
              <svg viewBox="0 0 191 100" role="img" aria-label="Laufschuh">
                <rect width="191" height="100" fill="#bfe0ff" />
                <path d="M42 34 Q58 46 76 34 L112 56 Q148 58 152 72 H42 Z" fill="#c21366" />
                <rect x="38" y="72" width="118" height="9" rx="4.5" fill="#1e1226" />
                <path d="M84 44 L78 52 M95 50 L89 58" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
            ) : (
              <span>kein Bild</span>
            )}
          </div>
          <div>
            <p className="cano-host">example.com</p>
            <p className="cano-title">{card.title}</p>
            {card.desc && <p className="cano-desc">{card.desc}</p>}
          </div>
        </div>
      }
      result={<p>{RESULT[kind]}</p>}
      onReset={() => setKind('title')}
    />
  );
}
