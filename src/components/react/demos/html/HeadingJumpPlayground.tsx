'use client';

import { useCallback, useRef, useState } from 'react';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-ueberschriften.css';

const TEXT = '<div class="bar"></div>';

const HTML = `<h1 id="u0">Laufschuh Alpha</h1>${TEXT}
<h2 id="u1">Bewertungen</h2>
<h3 id="u2">Kim: Passt gut</h3>${TEXT}
<h3 id="u3">Ali: Etwas eng</h3>${TEXT}
<h2 id="u4">Versand</h2>${TEXT}`;

const CSS = `body { padding: 10px 14px; }
h1, h2, h3 { width: fit-content; margin: 5px 0 3px; padding: 0 5px; border-radius: 4px; line-height: 1.3; }
h1 { font-size: 19px; }
h2 { font-size: 16px; }
h3 { font-size: 13px; }
.bar { height: 5px; margin: 3px 5px; border-radius: 3px; background: #e3dbe8; }`;

const KEYS = [
  { key: 'H', level: 0, label: 'alle' },
  { key: '2', level: 2, label: 'h2' },
  { key: '3', level: 3, label: 'h3' },
] as const;

/** Modell der Schnellnavigation: springt über die echten Überschriften der Vorschau. */
export default function HeadingJumpPlayground() {
  const docRef = useRef<Document | null>(null);
  const [pos, setPos] = useState(-1);
  const [said, setSaid] = useState('Noch nichts angesagt.');

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
  }, []);

  const jump = (level: number) => {
    const all = Array.from(docRef.current?.querySelectorAll('h1, h2, h3') ?? []);
    const next = all.findIndex((h, i) => i > pos && (level === 0 || h.localName === `h${level}`));
    if (next === -1) {
      setSaid('Keine weitere Überschrift dieser Art.');
      return;
    }
    setPos(next);
    setSaid(`${all[next].textContent}, Überschrift Ebene ${all[next].localName[1]}`);
  };

  const reset = () => {
    setPos(-1);
    setSaid('Noch nichts angesagt.');
  };

  return (
    <Playground
      title="Springen"
      task="Komm mit wenigen Sprüngen zu „Versand“."
      onReset={reset}
      controls={
        <div className="uesp-keys">
          {KEYS.map((k) => (
            <button key={k.key} type="button" className="btn btn-ghost" aria-label={`${k.key} ${k.label}: nächste Überschrift`} onClick={() => jump(k.level)}>
              <kbd>{k.key}</kbd> {k.label}
            </button>
          ))}
        </div>
      }
      preview={
        <LivePreview
          title="Vorschau: Produktseite mit Überschriften"
          html={HTML}
          css={pos < 0 ? CSS : `${CSS}\n#u${pos} { outline: 3px solid #c21366; }`}
          minHeight={150}
          onRender={onRender}
        />
      }
      aside={
        <div className="uesp-panel">
          <p className="uesp-label">Ansage</p>
          <p className="uesp-said" role="status">
            {said}
          </p>
        </div>
      }
      note="Modell mit Buttons, kein echter Screenreader."
    />
  );
}
