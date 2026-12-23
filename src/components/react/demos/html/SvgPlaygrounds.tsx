'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-svg.css';

/*
 * Zwei kleine Playgrounds für html/svg. Beide zeigen echtes SVG im iframe, nichts ist nachgebaut.
 * 1. ViewBoxPlayground: dasselbe SVG in 24, 48 und 96px. Nur die viewBox ändert sich.
 * 2. SvgEmbedPlayground: dasselbe Herz auf vier Wegen eingebunden, in einem hellen und einem dunklen Button.
 */

const HEART = 'M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z';

/** Die Zeile, um die es gerade geht, und ein Satz dazu */
function CodeAndStatus({ code, status }: { code: string; status: string }) {
  return (
    <div>
      <code className="svgl-code">{code}</code>
      <p className="svgl-status" role="status">
        {status}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. viewBox                                                                                 */
/* ------------------------------------------------------------------------------------------ */

type Box = 'ganz' | 'teil' | 'fehlt';

const BOX: Record<Box, { attr: string; status: string }> = {
  ganz: {
    attr: 'viewBox="0 0 24 24"',
    status: 'Die ganze Zeichnung füllt jede Größe. Der Browser rechnet um.',
  },
  teil: {
    attr: 'viewBox="12 0 12 12"',
    status: 'Nur das Viertel oben rechts, dafür doppelt so groß.',
  },
  fehlt: {
    attr: '<!-- keine viewBox -->',
    status: 'Nichts wächst mit: Das Herz bleibt 24px groß. Nur bei 24px fällt es nicht auf.',
  },
};

const BOX_CSS = `body { display: flex; gap: 16px; align-items: end; justify-content: center; padding: 12px; }
figure { margin: 0; text-align: center; font-size: 13px; }
svg { display: block; margin: 0 auto 4px; fill: #c21366; background: #fdeaf2; outline: 1px solid #8a7895; }`;

export function ViewBoxPlayground() {
  const [box, setBox] = useState<Box>('ganz');
  const attr = box === 'fehlt' ? '' : ` ${BOX[box].attr}`;
  const html = [24, 48, 96]
    .map((n) => `<figure><svg width="${n}" height="${n}"${attr} aria-hidden="true"><path d="${HEART}"></path></svg><figcaption>${n}px</figcaption></figure>`)
    .join('');

  return (
    <Playground
      title="viewBox"
      task="Dreimal dasselbe Herz. Ändere die viewBox."
      onReset={() => setBox('ganz')}
      controls={
        <Segmented
          label="viewBox"
          value={box}
          onChange={setBox}
          options={[
            { value: 'ganz', label: 'ganz' },
            { value: 'teil', label: 'Ausschnitt' },
            { value: 'fehlt', label: 'fehlt' },
          ]}
        />
      }
      preview={<LivePreview title="Vorschau: dasselbe SVG in 24, 48 und 96 Pixeln" html={html} css={BOX_CSS} minHeight={140} />}
      aside={<CodeAndStatus code={BOX[box].attr} status={BOX[box].status} />}
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Vier Wege in die Seite                                                                  */
/* ------------------------------------------------------------------------------------------ */

type Way = 'img' | 'inline' | 'use' | 'css';

/** Die „Datei“ herz.svg. Auch sie sagt fill="currentColor", trotzdem kommt keine Farbe an. */
const FILE = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="${HEART}"/></svg>`,
)}`;

const SPRITE = `<svg style="display:none"><symbol id="herz" viewBox="0 0 24 24"><path fill="currentColor" d="${HEART}"></path></symbol></svg>`;

const WAYS: Record<Way, { icon: string; before?: string; code: string; status: string }> = {
  img: {
    icon: `<img src="${FILE}" alt="" width="24" height="24">`,
    code: '<img src="herz.svg" alt="">',
    status: 'Schwarz. Die Datei kennt die Textfarbe des Buttons nicht.',
  },
  inline: {
    icon: `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="${HEART}"></path></svg>`,
    code: '<svg viewBox="0 0 24 24">…</svg>',
    status: 'Das Herz gehört zur Seite und nimmt die Textfarbe an.',
  },
  use: {
    before: SPRITE,
    icon: '<svg width="24" height="24" aria-hidden="true"><use href="#herz"></use></svg>',
    code: '<svg><use href="#herz"/></svg>',
    status: 'Eine Kopie aus dem Sprite. Sie erbt die Textfarbe.',
  },
  css: {
    icon: '<span class="herz"></span>',
    code: 'background: url(herz.svg)',
    status: 'Schwarz wie beim img. Auch hier ist die Datei für sich allein.',
  },
};

const WAY_CSS = `body { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; padding: 16px 8px; }
button { display: inline-flex; gap: 8px; align-items: center; padding: 10px 14px; border: 2px solid #c21366; border-radius: 10px; font: 600 16px system-ui, sans-serif; color: #c21366; background: #fff; }
button.dunkel { color: #fff; background: #2b1d36; border-color: #2b1d36; }
.herz { width: 24px; height: 24px; background: url("${FILE}") center / contain no-repeat; }`;

export function SvgEmbedPlayground() {
  const [way, setWay] = useState<Way>('img');
  const w = WAYS[way];
  const html = `${w.before ?? ''}<button type="button">${w.icon}Merken</button><button type="button" class="dunkel">${w.icon}Merken</button>`;

  return (
    <Playground
      title="Vier Wege"
      task="Wann übernimmt das Herz die Textfarbe?"
      onReset={() => setWay('img')}
      controls={
        <Segmented
          label="So eingebunden"
          value={way}
          onChange={setWay}
          options={[
            { value: 'img', label: 'img' },
            { value: 'inline', label: 'inline' },
            { value: 'use', label: 'use' },
            { value: 'css', label: 'CSS' },
          ]}
        />
      }
      preview={<LivePreview title="Vorschau: heller und dunkler Button mit Herz" html={html} css={WAY_CSS} minHeight={80} />}
      aside={<CodeAndStatus code={w.code} status={w.status} />}
    />
  );
}
