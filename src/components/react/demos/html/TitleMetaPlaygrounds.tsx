'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-title-meta-viewport.css';

/*
 * Zwei kleine Playgrounds für html/title-meta-viewport.
 * 1. TitleTabsPlayground: drei Seiten eines Shops in einer nachgebauten Tab-Leiste. Gekürzt wird echt, mit text-overflow.
 * 2. ViewportPlayground: dieselbe Seite in einem 320px breiten „Handy“. Ein iframe wertet meta viewport nicht aus.
 *    Deshalb bekommt es die Breite, die der Browser auf dem Handy nehmen würde, und wird per transform verkleinert.
 *    Layout, Media Query und innerWidth im iframe sind echt. Die Breiten 980, 600 und 320 sind in Chromium
 *    mit Handy-Emulation (320px) nachgemessen.
 */

/** Die Zeile, um die es gerade geht, und ein Satz dazu */
function CodeAndStatus({ code, status }: { code: string; status: string }) {
  return (
    <div>
      <code className="tmv-code">{code}</code>
      <p className="tmv-status" role="status">
        {status}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. title in schmalen Tabs                                                                  */
/* ------------------------------------------------------------------------------------------ */

type Style = 'marke' | 'markeVorn' | 'themaVorn';

const PAGES = ['Trekkingrucksack 40 l', 'Kuppelzelt für zwei', 'Versand und Rückgabe'] as const;

const TITLES: Record<Style, { build: (page: string) => string; status: string }> = {
  marke: {
    build: () => 'Bergladen',
    status: 'Drei Seiten, ein Name. Welcher Tab war das Zelt?',
  },
  markeVorn: {
    build: (page) => `Bergladen – ${page}`,
    status: 'Die Titel sind verschieden, aber der Unterschied ist abgeschnitten.',
  },
  themaVorn: {
    build: (page) => `${page} – Bergladen`,
    status: 'Das Wichtige steht vorn. Jeder Tab ist zu erkennen.',
  },
};

export function TitleTabsPlayground() {
  const [style, setStyle] = useState<Style>('marke');
  const t = TITLES[style];

  return (
    <Playground
      title="Drei Tabs"
      task="Findest du den Tab mit dem Zelt?"
      onReset={() => setStyle('marke')}
      controls={
        <Segmented
          label="Aufbau des Titels"
          value={style}
          onChange={setStyle}
          options={[
            { value: 'marke', label: 'Marke' },
            { value: 'markeVorn', label: 'Marke vorn' },
            { value: 'themaVorn', label: 'Thema vorn' },
          ]}
        />
      }
      previewLabel="Nachgebaute Tab-Leiste"
      preview={
        <ul className="tmv-tabs" aria-label="Titel der drei Tabs">
          {PAGES.map((page) => (
            <li key={page}>
              <span>{t.build(page)}</span>
            </li>
          ))}
        </ul>
      }
      aside={<CodeAndStatus code={`<title>${t.build(PAGES[1])}</title>`} status={t.status} />}
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. viewport                                                                                */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'fehlt' | 'fest' | 'geraet';

/** Breite des nachgestellten Handys in CSS-Pixeln und wie groß es auf der Lern-Seite erscheint */
const DEVICE = 320;
const SHOWN = 272;
const SHOWN_HEIGHT = 176;

const MODES: Record<Mode, { width: number; code: string; status: string }> = {
  fehlt: {
    width: 980,
    code: '<!-- kein meta viewport -->',
    status: 'Desktop-Layout, auf ein Drittel verkleinert.',
  },
  fest: {
    width: 600,
    code: 'content="width=600"',
    status: 'Auch das wird verkleinert.',
  },
  geraet: {
    width: DEVICE,
    code: 'content="width=device-width"',
    status: 'Passt genau. Die Media Query greift.',
  },
};

const SHOP_HTML = `<header><b>Bergladen</b><span>Zelte · Rucksäcke · Hilfe</span></header>
<main><div class="bild"></div><div><h1>Trekkingrucksack 40 l</h1><p>129 Euro, sofort lieferbar</p></div></main>`;

const SHOP_CSS = `body { padding: 0; }
header { display: flex; justify-content: space-between; padding: 10px 14px; color: #fff; background: #2b1d36; }
main { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; padding: 14px; }
h1 { margin: 0; font-size: 20px; line-height: 1.3; }
p { margin: 4px 0 0; }
.bild { height: 150px; border-radius: 10px; background: linear-gradient(160deg, #bfe0ff 45%, #2f7a57 46%); }
@media (max-width: 480px) {
  header span { display: none; }
  main { grid-template-columns: 1fr; gap: 8px; }
  .bild { height: 72px; }
}`;

export function ViewportPlayground() {
  const [mode, setMode] = useState<Mode>('fehlt');
  const [measured, setMeasured] = useState<number | null>(null);
  const m = MODES[mode];
  const scale = SHOWN / m.width;

  return (
    <Playground
      title="viewport"
      task="Wann ist der Text ohne Zoom lesbar?"
      onReset={() => setMode('fehlt')}
      controls={
        <Segmented
          label="Angabe im head"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'fehlt', label: 'fehlt' },
            { value: 'fest', label: '600' },
            { value: 'geraet', label: 'device-width' },
          ]}
        />
      }
      previewLabel="Nachgestellt: Handy, 320px breit"
      preview={
        <div className="tmv-phone" style={{ width: SHOWN, height: SHOWN_HEIGHT }}>
          <div style={{ width: m.width, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
            <LivePreview
              title="Vorschau: Produktseite auf einem Handy"
              html={SHOP_HTML}
              css={SHOP_CSS}
              minHeight={Math.ceil(SHOWN_HEIGHT / scale)}
              onRender={(doc) => setMeasured(doc.defaultView?.innerWidth ?? null)}
            />
          </div>
        </div>
      }
      aside={<CodeAndStatus code={m.code} status={`${measured === null ? '' : `innerWidth: ${measured}px. `}${m.status}`} />}
    />
  );
}
