'use client';

import { useCallback, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-ueberschriften.css';

type Variant = 'clean' | 'jump' | 'bold';

const OPTIONS = [
  { value: 'clean', label: 'sauber' },
  { value: 'jump', label: 'Sprung' },
  { value: 'bold', label: 'nur fett' },
] as const;

// Die Größe kommt nur aus den Klassen. Deshalb sehen alle drei Varianten gleich aus.
const CSS = `body { padding: 12px 14px; }
.xl, .m, .s { margin: 0; font-weight: 700; line-height: 1.3; }
.xl { font-size: 22px; }
.m { margin-top: 8px; font-size: 17px; }
.s { margin-top: 4px; font-size: 14px; }`;

const page = (m: string, s: string) => `<h1 class="xl">Laufschuh Alpha</h1>
<${m} class="m">Bewertungen</${m}>
<${s} class="s">Kim: Passt gut</${s}>
<${m} class="m">Versand</${m}>`;

const HTML: Record<Variant, string> = {
  clean: page('h2', 'h3'),
  jump: page('h3', 'h4'),
  bold: page('p', 'p'),
};

const RESULT: Record<Variant, string> = {
  clean: 'Die Gliederung stimmt.',
  jump: 'Gleiche Optik, aber die h2 fehlt.',
  bold: 'Gleiche Optik, aber drei Titel fehlen.',
};

interface Item {
  level: number;
  text: string;
}

/** Gleiche Optik, andere Gliederung: Die Liste wird aus dem echten DOM der Vorschau gelesen. */
export default function HeadingOutlinePlayground() {
  const [variant, setVariant] = useState<Variant>('clean');
  const [items, setItems] = useState<Item[]>([]);

  const onRender = useCallback((doc: Document) => {
    setItems(
      Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((h) => ({
        level: Number(h.localName[1]),
        text: h.textContent ?? '',
      })),
    );
  }, []);

  return (
    <Playground
      title="Nur Optik?"
      task="Was ändert sich nur in der Liste?"
      onReset={() => setVariant('clean')}
      controls={<Segmented label="Markup" value={variant} options={OPTIONS} onChange={setVariant} />}
      preview={
        <div data-a11y-demo={variant === 'clean' ? undefined : 'bad'}>
          <LivePreview title="Vorschau: Produktseite" html={HTML[variant]} css={CSS} minHeight={120} onRender={onRender} />
        </div>
      }
      aside={
        <div className="uesp-panel">
          <p className="uesp-label">Überschriften im DOM</p>
          <ol className="uesp-outline">
            {items.map((it, i) => (
              <li key={i} style={{ paddingInlineStart: (it.level - 1) * 18 }}>
                <code>h{it.level}</code>
                {it.text}
                {i > 0 && it.level > items[i - 1].level + 1 && <span className="uesp-jump">Sprung</span>}
              </li>
            ))}
          </ol>
          <p className="uesp-result" role="status">
            {RESULT[variant]}
          </p>
        </div>
      }
    />
  );
}
