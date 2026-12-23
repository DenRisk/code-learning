'use client';

import { useCallback, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/html-strukturierte-daten.css';

/*
 * Zwei kleine Demos für html/strukturierte-daten. Das Markup ist fest vorgegeben und liegt im
 * iframe ohne Skripte. So landet kein Beispiel-JSON-LD im Dokument der Lern-Seite.
 * 1. JsonLdCheckDemo: liest das echte JSON-LD aus dem DOM und vergleicht es mit dem sichtbaren Text.
 * 2. JsonLdEscapeDemo: zeigt, wo der HTML-Parser das script-Element beendet.
 * Der Code steht direkt in der Demo, denn er ist das Thema.
 */

const PREVIEW_CSS = 'body{padding:8px 14px}h4,p{margin:0}h4{font-size:17px}';

function readJson(doc: Document): { text: string; data: unknown } {
  const text = doc.querySelector('script[type="application/ld+json"]')?.textContent ?? '';
  try {
    return { text, data: JSON.parse(text) };
  } catch {
    return { text, data: null };
  }
}

/* ---------- 1. Drei Prüfungen ---------- */

type Fault = 'none' | 'comma' | 'price' | 'offer';

const FAULT_OPTIONS = [
  { value: 'none' as const, label: 'keiner' },
  { value: 'comma' as const, label: 'Komma' },
  { value: 'price' as const, label: 'Preis' },
  { value: 'offer' as const, label: 'Angebot' },
];

const productJson = (fault: Fault) => {
  const head = ['{', '  "@context": "https://schema.org",', '  "@type": "Product",'];
  if (fault === 'offer') return [...head, '  "name": "Fahrradhelm Tour"', '}'].join('\n');
  return [
    ...head,
    '  "name": "Fahrradhelm Tour",',
    '  "offers": {',
    '    "@type": "Offer",',
    `    "price": ${fault === 'price' ? '69.90' : '79.90'},`,
    `    "priceCurrency": "EUR"${fault === 'comma' ? ',' : ''}`,
    '  }',
    '}',
  ].join('\n');
};

/** Nur die Zeilen, in denen die Fehler stecken. Das ganze Objekt steht in der Lektion. */
const excerpt = (json: string) =>
  json
    .split('\n')
    .slice(3, -1)
    .filter((line) => !line.includes('@type'))
    .map((line) => line.slice(2))
    .join('\n');

const FAULT_TEXT: Record<Fault, string> = {
  none: 'Alles passt zusammen.',
  comma: 'Ein Komma zu viel hinter "EUR": Der ganze Block ist nicht lesbar.',
  price: 'Das JSON ist gültig, nennt aber einen anderen Preis als die Seite.',
  offer: 'Das JSON ist gültig, aber das Angebot mit dem Preis fehlt.',
};

interface Checks {
  readable: boolean;
  offer: boolean;
  same: boolean;
}

const check = (label: string, ok: boolean | undefined) => ({
  label,
  value: ok === undefined ? '…' : ok ? 'ja' : 'nein',
  tone: ok === undefined ? undefined : ok ? ('good' as const) : ('bad' as const),
});

export function JsonLdCheckDemo() {
  const [fault, setFault] = useState<Fault>('none');
  const [checks, setChecks] = useState<Checks | null>(null);

  const onRender = useCallback((doc: Document) => {
    const data = readJson(doc).data as { offers?: { price?: number } } | null;
    const visible = parseFloat((doc.querySelector('.price')?.textContent ?? '').replace(',', '.'));
    const next = { readable: data !== null, offer: data?.offers !== undefined, same: data?.offers?.price === visible };
    setChecks((cur) => (cur && cur.readable === next.readable && cur.offer === next.offer && cur.same === next.same ? cur : next));
  }, []);

  const json = productJson(fault);

  return (
    <MiniPlayground
      title="JSON-LD prüfen"
      task="Bau einen Fehler ein. Welche Prüfung bemerkt ihn?"
      onReset={() => setFault('none')}
      controls={<Segmented label="Fehler im JSON-LD" value={fault} options={FAULT_OPTIONS} onChange={setFault} />}
      result={FAULT_TEXT[fault]}
    >
      <LivePreview
        title="Vorschau: Produktseite"
        minHeight={64}
        css={PREVIEW_CSS}
        html={`<h4>Fahrradhelm Tour</h4><p class="price">79,90 €</p><script type="application/ld+json">${json}</script>`}
        onRender={onRender}
      />
      <div className="sdt-code">
        <MiniCode lang="html" label="Auszug aus dem JSON-LD" code={excerpt(json)} />
      </div>
      <Facts
        items={[
          check('JSON ist lesbar', checks?.readable),
          check('Angebot ist da', checks?.offer),
          check('Preis wie auf der Seite', checks?.same),
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. </script> im Text ---------- */

type Output = 'raw' | 'escaped';

const OUTPUT_OPTIONS = [
  { value: 'raw' as const, label: 'roh' },
  { value: 'escaped' as const, label: 'als \\u003c' },
];

const REVIEW = { '@type': 'Review', name: 'Toll </script> Helm' };

export function JsonLdEscapeDemo() {
  const [output, setOutput] = useState<Output>('raw');
  const [valid, setValid] = useState<boolean | null>(null);

  const onRender = useCallback((doc: Document) => setValid(readJson(doc).data !== null), []);

  const json = JSON.stringify(REVIEW);
  const safe = output === 'raw' ? json : json.replace(/</g, '\\u003c');

  return (
    <MiniPlayground
      title="Das Skript-Ende"
      task={
        <>
          Im Titel der Bewertung steht <code>{'</script>'}</code>. Schreib das <code>{'<'}</code> um und schau, was von der Seite
          verschwindet.
        </>
      }
      onReset={() => setOutput('raw')}
      controls={<Segmented label="Zeichen < im JSON" value={output} options={OUTPUT_OPTIONS} onChange={setOutput} />}
      result={
        output === 'raw' ? (
          'Das Skript endet mitten im Text. Der Rest landet auf der Seite.'
        ) : (
          <>
            Der Parser sieht kein <code>{'</script>'}</code> mehr. Das JSON behält den Text.
          </>
        )
      }
    >
      <div className="sdt-code">
        <MiniCode
          lang="html"
          label="HTML vom Server"
          code={`<script type="application/ld+json">\n${safe.replace('","', '",\n"')}\n</script>`}
        />
      </div>
      <LivePreview
        title="Vorschau: Seite mit Bewertung"
        minHeight={64}
        css={PREVIEW_CSS}
        html={`<h4>Fahrradhelm Tour</h4><script type="application/ld+json">${safe}</script>`}
        onRender={onRender}
      />
      <Facts items={[check('JSON ist lesbar', valid ?? undefined)]} />
    </MiniPlayground>
  );
}
