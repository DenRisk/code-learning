'use client';

import { useCallback, useState } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-valides-html.css';

/*
 * Zwei kleine Playgrounds für html/valides-html.
 * 1. ValidButBad: drei gleich aussehende Knöpfe. Die Tab-Stopps zählt die Demo im echten DOM der Vorschau,
 *    das Urteil des Validators steht fest im Code (Content-Modell von a, Event-Attribute sind überall erlaubt).
 * 2. BrBreak: feste Umbrüche mit br gegen Umbrüche durch den Browser. Die Zeilen misst die Demo.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Valide heißt nicht gut                                                                  */
/* ------------------------------------------------------------------------------------------ */

type Variant = 'both' | 'div' | 'link';

const VARIANTS = [
  { value: 'both', label: 'Link + Button' },
  { value: 'div', label: 'div' },
  { value: 'link', label: 'Link' },
] as const;

const MARKUP: Record<Variant, { html: string; valid: boolean; text: string }> = {
  both: {
    html: `<a href="/kasse/">
  <button class="btn">Zur Kasse</button>
</a>`,
    valid: false,
    text: 'Zwei Stopps für eine Aktion. Das meldet der Validator.',
  },
  div: {
    html: `<div class="btn" onclick="zurKasse()">
  Zur Kasse
</div>`,
    valid: true,
    text: 'Fehlerfrei, aber mit der Tastatur nicht erreichbar.',
  },
  link: {
    html: `<a class="btn" href="/kasse/">
  Zur Kasse
</a>`,
    valid: true,
    text: 'Fehlerfrei und bedienbar: ein Link, ein Stopp.',
  },
};

const BTN_CSS = `body { padding: 14px 16px; }
.btn { box-sizing: border-box; display: inline-block; width: 150px; padding: 9px 12px; border: 0; border-radius: 8px;
  background: #8f0f4c; color: #fff; font: 700 16px/1.5 system-ui, sans-serif; text-align: center;
  text-decoration: none; cursor: pointer; }
:focus-visible { outline: 3px solid #1e1226; outline-offset: 2px; }`;

/** Gemeinsamer Handler: Links in der Vorschau sollen nicht navigieren */
const stopLinks = (event: Event) => {
  if ((event.target as Element | null)?.closest?.('a[href]')) event.preventDefault();
};

export function ValidButBadPlayground() {
  const [variant, setVariant] = useState<Variant>('both');
  const [stops, setStops] = useState<number | null>(null);
  const { html, valid, text } = MARKUP[variant];

  const onRender = useCallback((doc: Document) => {
    // Gleiche Funktion: mehrfaches Anmelden bleibt ein Listener
    doc.addEventListener('click', stopLinks);
    setStops(Array.from(doc.body.querySelectorAll<HTMLElement>('*')).filter((el) => el.tabIndex >= 0).length);
  }, []);

  return (
    <div className="valh-mini">
      <Playground
        title="Valide heißt nicht gut"
        task="Welcher Knopf ist valide, aber kaputt?"
        onReset={() => setVariant('both')}
        controls={<Segmented label="Gebaut als" value={variant} options={VARIANTS} onChange={setVariant} />}
        preview={
          <div data-a11y-demo={variant === 'link' ? undefined : 'bad'}>
            <LivePreview title="Vorschau: Knopf „Zur Kasse“" html={html} css={BTN_CSS} minHeight={70} onRender={onRender} />
          </div>
        }
        aside={
          <div className="valh-panel">
            <code className="valh-code">{html}</code>
            <dl className="valh-rows">
              <div>
                <dt>Validator</dt>
                <dd>{valid ? 'kein Fehler' : 'meldet Fehler'}</dd>
              </div>
              <div>
                <dt>Tab-Stopps (gemessen)</dt>
                <dd>{stops ?? '…'}</dd>
              </div>
            </dl>
            <p className="valh-status" role="status">
              {text}
            </p>
          </div>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Feste Umbrüche mit br                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Break = 'br' | 'auto';

const BREAKS = [
  { value: 'br', label: 'mit br' },
  { value: 'auto', label: 'ohne br' },
] as const;

const BREAK_HTML: Record<Break, string> = {
  br: '<p>Ab 50 Euro liefern wir<br>kostenlos nach Hause<br>oder in deine Filiale.</p>',
  auto: '<p>Ab 50 Euro liefern wir kostenlos nach Hause oder in deine Filiale.</p>',
};

export function BrBreakPlayground() {
  const [kind, setKind] = useState<Break>('br');
  const [width, setWidth] = useState(240);
  const [lines, setLines] = useState<number | null>(null);

  const onRender = useCallback((doc: Document) => {
    const p = doc.querySelector('p');
    if (p) setLines(Math.round(p.offsetHeight / 24)); // Zeilenhöhe 24px, siehe CSS unten
  }, []);

  return (
    <div className="valh-mini">
      <Playground
        title="Umbrüche mit br"
        task="Zieh die Breite nach links."
        onReset={() => {
          setKind('br');
          setWidth(240);
        }}
        controls={
          <>
            <Segmented label="Text" value={kind} options={BREAKS} onChange={setKind} />
            <Slider label="Breite" value={width} min={130} max={240} step={10} unit="px" onChange={setWidth} />
          </>
        }
        preview={
          <LivePreview
            title="Vorschau: Absatz mit Lieferhinweis"
            html={BREAK_HTML[kind]}
            css={`body { padding: 12px; }
  p { box-sizing: content-box; width: ${width}px; margin: 0; font-size: 16px; line-height: 24px; border-inline-end: 2px dashed #8c7799; }`}
            minHeight={168}
            onRender={onRender}
          />
        }
        aside={
          <div className="valh-panel">
            <p className="valh-status" role="status">
              {lines ?? '…'} Zeilen bei {width}px.{' '}
              {kind === 'br' ? 'Die drei Teile brechen einzeln um.' : 'Der Browser füllt jede Zeile auf.'}
            </p>
          </div>
        }
      />
    </div>
  );
}
