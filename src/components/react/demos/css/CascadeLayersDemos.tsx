'use client';

import { useCallback, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Demo zur Lektion „Cascade Layers“: Zwei Regeln färben denselben Button.
// Welche gewinnt, hängt an der Reihenfolge der Layer, nicht an der Spezifität. Die Farbe misst der Browser.

type Last = 'components' | 'base';
const LAST_OPTIONS = [
  { value: 'components' as const, label: 'components' },
  { value: 'base' as const, label: 'base' },
];

const COLOR_NAMES: Record<string, string> = {
  'rgb(107, 42, 140)': 'Violett',
  'rgb(214, 24, 111)': 'Magenta',
};

const HTML = '<button type="button" id="buchen" class="button">Jetzt buchen</button>';

export function LayerOrderDemo() {
  const [last, setLast] = useState<Last>('components');
  const [strong, setStrong] = useState(false);
  const [color, setColor] = useState<string | null>(null);

  const baseSelector = strong ? '#buchen' : '.button';
  const layers = last === 'components' ? 'base, components' : 'components, base';
  const css = `@layer ${layers};

@layer base {
  ${baseSelector} { background: #6b2a8c; } /* Violett */
}

@layer components {
  .button { background: #d6186f; } /* Magenta */
}`;
  // Aussehen ohne background: Eine Regel ohne Layer würde sonst beide Layer schlagen
  const look = `
body { display: grid; place-items: center; }
.button { min-height: 48px; padding: 0 24px; border: 0; border-radius: 999px; font: inherit; font-weight: 700; color: #fff; }`;

  const onRender = useCallback((doc: Document) => {
    const button = doc.querySelector('.button');
    const win = doc.defaultView;
    if (button && win) setColor(win.getComputedStyle(button).backgroundColor);
  }, []);

  return (
    <MiniPlayground
      title="Reihenfolge oder Spezifität?"
      task="Stärke base mit einer ID. Setz base dann ans Ende. Was ändert die Farbe?"
      onReset={() => {
        setLast('components');
        setStrong(false);
      }}
      controls={
        <>
          <Segmented label="Letzter Layer" value={last} options={LAST_OPTIONS} onChange={setLast} />
          <Toggle label="ID als Selektor in base" checked={strong} onChange={setStrong} />
        </>
      }
      result={
        <>
          <code>{last}</code> gewinnt, weil dieser Layer zuletzt genannt ist.{' '}
          {strong &&
            (last === 'components'
              ? 'Die ID in base hilft nicht: Spezifität zählt nur innerhalb eines Layers.'
              : 'Die ID ist dafür nicht nötig.')}
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: ein Button, den zwei Regeln färben" html={HTML} css={css + look} minHeight={80} onRender={onRender} />
      <Facts
        items={[
          { label: 'Reihenfolge', value: <code>{layers}</code> },
          {
            label: (
              <>
                Regel in <code>base</code>
              </>
            ),
            value: (
              <>
                <code>{baseSelector}</code> Violett
              </>
            ),
          },
          {
            label: (
              <>
                Regel in <code>components</code>
              </>
            ),
            value: (
              <>
                <code>.button</code> Magenta
              </>
            ),
          },
          { label: 'Farbe des Buttons (gemessen)', value: color ? (COLOR_NAMES[color] ?? color) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
