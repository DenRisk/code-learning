'use client';

import { useEffect, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/html-canonical-open-graph.css';

// Zwei kleine Demos für html/canonical-open-graph.
// Beide lesen festes Markup mit DOMParser: Nichts wird geladen, ausgeführt oder in die Seite eingefügt.

/* ---------- 1. Absolute oder relative Adresse im canonical-Link ---------- */

// <base> steht für die Adresse der Testkopie. Die Zieladresse liest die Demo aus link.href.

type HrefKind = 'absolute' | 'relative' | 'bare';

const PAGE = 'https://staging.example.com/laufschuh';
const TARGET = 'https://example.com/laufschuh';

const HREF: Record<HrefKind, string> = {
  absolute: TARGET,
  relative: '/laufschuh',
  bare: 'example.com/laufschuh',
};

const HREF_OPTIONS = [
  { value: 'absolute' as const, label: 'absolut' },
  { value: 'relative' as const, label: 'relativ' },
  { value: 'bare' as const, label: 'ohne https' },
];

const HREF_RESULT: Record<HrefKind, string> = {
  absolute: 'Gut: Auch die Testkopie nennt die echte Seite.',
  relative: 'Schlecht: Die Testkopie nennt sich selbst als Hauptadresse.',
  bare: 'Schlecht: Ohne https:// wird die Domain zu einem Ordner.',
};

function resolve(href: string): string {
  const html = `<head><base href="${PAGE}"><link rel="canonical" href="${href}"></head>`;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? '';
}

export function CanonicalUrlDemo() {
  const [kind, setKind] = useState<HrefKind>('absolute');
  const [url, setUrl] = useState(TARGET);

  // DOMParser gibt es nur im Browser, nicht beim Vorrendern
  useEffect(() => setUrl(resolve(HREF[kind])), [kind]);

  return (
    <MiniPlayground
      title="Wohin zeigt der Link?"
      task="Die Seite läuft als Testkopie auf staging.example.com. Welche Schreibweise nennt trotzdem die echte Seite?"
      onReset={() => setKind('absolute')}
      controls={<Segmented label="href am canonical-Link" value={kind} options={HREF_OPTIONS} onChange={setKind} />}
      result={HREF_RESULT[kind]}
    >
      <dl className="cano-stage cano-rows">
        <div>
          <dt>Im Quelltext</dt>
          <dd>href=&quot;{HREF[kind]}&quot;</dd>
        </div>
        <div>
          <dt>Der Browser macht daraus</dt>
          <dd data-state={url === TARGET ? 'good' : 'bad'}>{url}</dd>
        </div>
      </dl>
    </MiniPlayground>
  );
}

/* ---------- 2. Link-Vorschau aus den Tags im HTML ---------- */

// DOMParser führt keine Skripte aus, liest also wie ein Crawler ohne JavaScript.
// Die Karte selbst ist nachgebaut, das Bild ein eigenes SVG.

type TagKind = 'title' | 'og' | 'js';

const SOURCE: Record<TagKind, string> = {
  title: `<head>
  <title>Laufschuh Luna | Beispielshop</title>
</head>`,
  og: `<head>
  <title>Laufschuh Luna | Beispielshop</title>
  <meta property="og:title"
        content="Laufschuh Luna">
  <meta property="og:description"
        content="Leicht und gut gedämpft.">
  <meta property="og:image"
        content="https://example.com/bilder/luna.jpg">
</head>`,
  js: `<head>
  <title>Beispielshop</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/main.js"></script>
</body>`,
};

const TAG_OPTIONS = [
  { value: 'title' as const, label: 'nur title' },
  { value: 'og' as const, label: 'Open Graph' },
  { value: 'js' as const, label: 'per JS' },
];

const TAG_RESULT: Record<TagKind, string> = {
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

export function LinkPreviewDemo() {
  const [kind, setKind] = useState<TagKind>('title');
  const [card, setCard] = useState<Card>(START);

  // DOMParser gibt es nur im Browser, nicht beim Vorrendern
  useEffect(() => setCard(readCard(SOURCE[kind])), [kind]);

  return (
    <MiniPlayground
      title="Die Karte im Chat"
      task="Wähl, welche Tags im HTML vom Server stehen. Die Karte ist nachgebaut."
      onReset={() => setKind('title')}
      controls={<Segmented label="Tags für die Vorschau" value={kind} options={TAG_OPTIONS} onChange={setKind} />}
      result={TAG_RESULT[kind]}
      details={[{ label: 'HTML vom Server', content: <MiniCode lang="html" code={SOURCE[kind]} label="HTML vom Server" /> }]}
    >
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
    </MiniPlayground>
  );
}
