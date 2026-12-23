'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/has.css';

// Zwei kleine Demos zur Lektion „:has()“. Ob ein Selektor passt, fragt matches() im Browser ab.

const fits = (el: Element | null, selector: string) => {
  try {
    return el?.matches(selector) ?? false;
  } catch {
    return false; // Der Browser kennt den Selektor nicht
  }
};

/* ---------- 1. Karte mit oder ohne Bild ---------- */

type Place = 'none' | 'child' | 'deep';
const PLACE_OPTIONS = [
  { value: 'none' as const, label: 'keins' },
  { value: 'child' as const, label: 'direkt' },
  { value: 'deep' as const, label: 'in <figure>' },
];

type Inner = 'img' | '> img';
const INNER_OPTIONS = [
  { value: 'img' as const, label: ':has(img)' },
  { value: '> img' as const, label: ':has(> img)' },
];

const IMG = '<img src="workshop.jpg" alt="">';
const IMG_SRC =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 72 72'%3E%3Crect width='72' height='72' fill='%236b2a8c'/%3E%3Ccircle cx='46' cy='30' r='14' fill='%23ff8a5b'/%3E%3Cpath d='M0 72 30 38l20 20 10-8 12 12v10z' fill='%23d6186f'/%3E%3C/svg%3E";

// Nur Aussehen, steht nicht im angezeigten Code
const CARD_LOOK = `
body { padding: 10px; }
.karte { padding: 12px; border-radius: 10px; background: #fbf3f1; }
figure { margin: 0; }
img { display: block; width: 56px; height: 56px; border-radius: 8px; }
h3 { margin: 0; font-size: 16px; line-height: 1.25; }
p { margin: 4px 0 0; font-size: 14px; line-height: 1.4; }`;

export function HasImageDemo() {
  const [place, setPlace] = useState<Place>('child');
  const [inner, setInner] = useState<Inner>('img');
  const [match, setMatch] = useState<boolean | null>(null);
  const selector = `.karte:has(${inner})`;

  const image = place === 'none' ? '' : place === 'child' ? `\n  ${IMG}` : `\n  <figure>${IMG}</figure>`;
  const html = `<article class="karte">${image}
  <div>
    <h3>Workshop Barrierefreiheit</h3>
    <p>Zwei Stunden, online.</p>
  </div>
</article>`;
  const css = `.karte {
  display: grid;
  gap: 12px;
}

${selector} {
  grid-template-columns: 56px 1fr;
}`;

  const onRender = useCallback((doc: Document) => setMatch(fits(doc.querySelector('.karte'), selector)), [selector]);

  return (
    <MiniPlayground
      title="Steckt ein Bild in der Karte?"
      task="Nimm das Bild weg. Setz es danach in ein <figure> und wechsle den Selektor."
      onReset={() => {
        setPlace('child');
        setInner('img');
      }}
      controls={
        <>
          <Segmented label="Bild in der Karte" value={place} options={PLACE_OPTIONS} onChange={setPlace} />
          <Segmented label="Selektor nach .karte" value={inner} options={INNER_OPTIONS} onChange={setInner} />
        </>
      }
      result={
        place === 'none'
          ? 'Kein Bild: eine Spalte. Der Text nutzt die ganze Breite.'
          : place === 'deep' && inner === '> img'
            ? 'Das Bild ist kein direktes Kind der Karte. Es bleibt bei einer Spalte.'
            : 'Der Selektor passt: Die Karte bekommt zwei Spalten.'
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={html} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: Karte mit oder ohne Bild"
        html={html.replace('workshop.jpg', IMG_SRC)}
        css={css + CARD_LOOK}
        minHeight={160}
        onRender={onRender}
      />
      <Facts items={[{ label: <code>{selector}</code>, value: match === null ? '…' : match ? 'passt' : 'passt nicht' }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Zustände im Formular ---------- */

const STATE_CSS = `.auswahl:has(input:checked) {
  background: var(--wash);
  outline: 2px solid var(--accent);
}

.fehler {
  display: none;
}

.feld:has(input:user-invalid) .fehler {
  display: block;
}`;

export function HasStateDemo() {
  const id = useId();
  const choice = useRef<HTMLLabelElement>(null);
  const field = useRef<HTMLDivElement>(null);
  // Zählt beim Zurücksetzen hoch: Neue Felder haben auch den Zustand :user-invalid nicht mehr
  const [round, setRound] = useState(0);
  const [m, setM] = useState({ checked: false, invalid: false });

  // Liest nur ab, was das CSS schon entschieden hat. setTimeout: erst, wenn das Verlassen des Felds verarbeitet ist.
  const read = () => {
    window.setTimeout(() => {
      setM({ checked: fits(choice.current, ':has(input:checked)'), invalid: fits(field.current, ':has(input:user-invalid)') });
    }, 0);
  };

  return (
    <MiniPlayground
      title="Die Box fragt ihr Feld ab"
      task="Setz den Haken. Tipp dann „anna“ als E-Mail-Adresse ein und verlass das Feld."
      onReset={() => {
        setRound(round + 1);
        setM({ checked: false, invalid: false });
      }}
      result={
        m.invalid
          ? 'Die Eingabe ist ungültig. Die Box um das Feld zeigt deshalb die Fehlermeldung.'
          : m.checked
            ? 'Der Haken sitzt. Deshalb ist die ganze Box markiert, nicht nur die Checkbox.'
            : 'Noch passt keiner der beiden Selektoren.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={STATE_CSS} label="CSS der beiden Boxen" /> }]}
    >
      <div key={round} className="hc-boxes">
        <label ref={choice} className="hc-choice">
          <input type="checkbox" onChange={read} />
          <span>Newsletter abonnieren</span>
        </label>
        <div ref={field} className="hc-field">
          <label htmlFor={`${id}-mail`}>E-Mail-Adresse</label>
          <input
            id={`${id}-mail`}
            type="email"
            autoComplete="off"
            placeholder="name@beispiel.de"
            aria-describedby={`${id}-err`}
            onChange={read}
            onBlur={read}
          />
          <p id={`${id}-err`} className="hc-field-error">
            Bitte gib eine E-Mail-Adresse mit @ ein.
          </p>
        </div>
      </div>
      <Facts
        items={[
          { label: <code>.auswahl:has(input:checked)</code>, value: m.checked ? 'passt' : 'passt nicht' },
          { label: <code>.feld:has(input:user-invalid)</code>, value: m.invalid ? 'passt' : 'passt nicht' },
        ]}
      />
    </MiniPlayground>
  );
}
