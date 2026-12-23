'use client';

import { useCallback, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-strukturierte-daten.css';

/*
 * Zwei kleine Playgrounds für html/strukturierte-daten. Das Markup ist fest vorgegeben und liegt im
 * iframe ohne Skripte. So landet kein Beispiel-JSON-LD im Dokument der Lern-Seite.
 * 1. JsonLdCheckPlayground: liest das echte JSON-LD aus dem DOM und vergleicht es mit dem sichtbaren Text.
 * 2. JsonLdEscapePlayground: zeigt, wo der HTML-Parser das script-Element beendet.
 */

const PREVIEW_CSS = 'body{padding:10px 14px}h4,p{margin:0}h4{font-size:17px}';

function readJson(doc: Document): { text: string; data: unknown } {
  const text = doc.querySelector('script[type="application/ld+json"]')?.textContent ?? '';
  try {
    return { text, data: JSON.parse(text) };
  } catch {
    return { text, data: null };
  }
}

/* ------------------------------------------------------------------ 1. Drei Prüfungen */

type Fault = 'none' | 'comma' | 'price' | 'offer';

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
  comma: 'Ein Komma zu viel: Nichts ist lesbar.',
  price: 'Lesbar, aber anders als auf der Seite.',
  offer: 'Lesbar, aber der Preis fehlt.',
};

interface Checks {
  readable: boolean;
  offer: boolean;
  same: boolean;
}

export function JsonLdCheckPlayground() {
  const [fault, setFault] = useState<Fault>('none');
  const [checks, setChecks] = useState<Checks | null>(null);

  const onRender = useCallback((doc: Document) => {
    const data = readJson(doc).data as { offers?: { price?: number } } | null;
    const visible = parseFloat((doc.querySelector('.price')?.textContent ?? '').replace(',', '.'));
    const next = { readable: data !== null, offer: data?.offers !== undefined, same: data?.offers?.price === visible };
    setChecks((cur) => (cur && cur.readable === next.readable && cur.offer === next.offer && cur.same === next.same ? cur : next));
  }, []);

  const rows: [string, boolean][] = checks
    ? [
        ['JSON', checks.readable],
        ['Angebot', checks.offer],
        ['Preis', checks.same],
      ]
    : [];
  const json = productJson(fault);

  return (
    <div className="sdt-mini">
      <Playground
        title="JSON-LD prüfen"
        task="Welche Prüfung merkt den Fehler?"
        controls={
          <Segmented
            label="Fehler im JSON-LD"
            value={fault}
            options={[
              { value: 'none', label: 'keiner' },
              { value: 'comma', label: 'Komma' },
              { value: 'price', label: 'Preis' },
              { value: 'offer', label: 'Angebot' },
            ]}
            onChange={setFault}
          />
        }
        preview={
          <LivePreview
            title="Vorschau: Produktseite"
            minHeight={70}
            css={PREVIEW_CSS}
            html={`<h4>Fahrradhelm Tour</h4><p class="price">79,90 €</p><script type="application/ld+json">${json}</script>`}
            onRender={onRender}
          />
        }
        result={
          <>
            <ul className="sdt-checks">
              {rows.map(([label, ok]) => (
                <li key={label} className={ok ? 'sdt-ok' : 'sdt-no'}>
                  {label}: <strong>{ok ? 'ja' : 'nein'}</strong>
                </li>
              ))}
            </ul>
            <p>{FAULT_TEXT[fault]}</p>
          </>
        }
        code={[{ lang: 'html', label: 'Auszug aus dem JSON-LD', code: excerpt(json) }]}
        onReset={() => setFault('none')}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ 2. </script> im Text */

type Output = 'raw' | 'escaped';

const REVIEW = { '@type': 'Review', name: 'Toll </script> Helm' };

export function JsonLdEscapePlayground() {
  const [output, setOutput] = useState<Output>('raw');
  const [valid, setValid] = useState<boolean | null>(null);

  const onRender = useCallback((doc: Document) => setValid(readJson(doc).data !== null), []);

  const json = JSON.stringify(REVIEW);
  const safe = output === 'raw' ? json : json.replace(/</g, '\\u003c');

  return (
    <div className="sdt-mini">
      <Playground
        title="Das Skript-Ende"
        task="Im Titel der Bewertung steht </script>."
        controls={
          <Segmented
            label="Zeichen < im JSON"
            value={output}
            options={[
              { value: 'raw', label: 'roh' },
              { value: 'escaped', label: 'als \\u003c' },
            ]}
            onChange={setOutput}
          />
        }
        preview={
          <LivePreview
            title="Vorschau: Seite mit Bewertung"
            minHeight={70}
            css={PREVIEW_CSS}
            html={`<h4>Fahrradhelm Tour</h4><script type="application/ld+json">${safe}</script>`}
            onRender={onRender}
          />
        }
        result={
          valid === null ? null : valid ? (
            <p>
              JSON lesbar: <strong>ja</strong>. Der Parser sieht kein <code>{'</script>'}</code> mehr, das JSON behält den Text.
            </p>
          ) : (
            <p>
              JSON lesbar: <strong>nein</strong>. Das Skript endet mitten im Text, der Rest landet auf der Seite.
            </p>
          )
        }
        code={[
          {
            lang: 'html',
            label: 'HTML vom Server',
            code: `<script type="application/ld+json">\n${safe.replace('","', '",\n"')}\n</script>`,
          },
        ]}
        onReset={() => setOutput('raw')}
      />
    </div>
  );
}
