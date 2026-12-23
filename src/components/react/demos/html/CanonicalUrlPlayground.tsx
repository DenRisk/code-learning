'use client';

import { useEffect, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-canonical-open-graph.css';

// Absolute oder relative Adresse im canonical-Link (html/canonical-open-graph).
// Festes Markup in einem Dokument aus DOMParser: nichts wird geladen oder in die Seite eingefügt.
// <base> steht für die Adresse der Testkopie. Die Zieladresse liest die Demo aus link.href.

type Kind = 'absolute' | 'relative' | 'bare';

const PAGE = 'https://staging.example.com/laufschuh';
const TARGET = 'https://example.com/laufschuh';

const HREF: Record<Kind, string> = {
  absolute: TARGET,
  relative: '/laufschuh',
  bare: 'example.com/laufschuh',
};

const RESULT: Record<Kind, string> = {
  absolute: 'Gut: Auch die Testkopie nennt die echte Seite.',
  relative: 'Schlecht: Die Testkopie nennt sich selbst als Hauptadresse.',
  bare: 'Schlecht: Ohne https:// wird die Domain zu einem Ordner.',
};

function resolve(href: string): string {
  const html = `<head><base href="${PAGE}"><link rel="canonical" href="${href}"></head>`;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? '';
}

export default function CanonicalUrlPlayground() {
  const [kind, setKind] = useState<Kind>('absolute');
  const [url, setUrl] = useState(TARGET);

  // DOMParser gibt es nur im Browser, nicht beim Vorrendern
  useEffect(() => setUrl(resolve(HREF[kind])), [kind]);

  return (
    <Playground
      title="Wohin zeigt der Link?"
      task="Die Seite läuft auf staging.example.com."
      controls={
        <Segmented
          label="href am canonical-Link"
          value={kind}
          options={[
            { value: 'absolute', label: 'absolut' },
            { value: 'relative', label: 'relativ' },
            { value: 'bare', label: 'ohne https' },
          ]}
          onChange={setKind}
        />
      }
      previewLabel="Aufgelöst"
      preview={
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
      }
      result={<p>{RESULT[kind]}</p>}
      onReset={() => setKind('absolute')}
    />
  );
}
