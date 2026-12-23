'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-listen.css';

/*
 * Zwei kleine Playgrounds für html/listen, beide mit echtem HTML in der Vorschau.
 * 1. Nummern steuern: start, reversed, value und type an derselben Liste.
 * 2. dl mit und ohne div-Gruppen: gleiches CSS, andere Zahl von Kindern (im Browser gezählt).
 * Fester Inhalt, keine Eingabe, keine Skripte in der Vorschau.
 */

const BASE = `body{padding:10px 12px}`;

/* ------------------------------------------------------------------------------------------ */
/* 1. Nummern steuern                                                                          */
/* ------------------------------------------------------------------------------------------ */

type Attr = 'none' | 'start' | 'reversed' | 'value';

function listHtml(attr: Attr, letters: boolean): string {
  const ol = `<ol${attr === 'start' ? ' start="4"' : ''}${attr === 'reversed' ? ' reversed' : ''}${letters ? ' type="A"' : ''}>`;
  return `${ol}
  <li>Build</li>
  <li${attr === 'value' ? ' value="7"' : ''}>Tests</li>
  <li>Release</li>
</ol>`;
}

const NUMBER_TEXT: Record<Attr, [numbers: ReactNode, letters: ReactNode]> = {
  none: ['Ohne Attribut zählt der Browser ab 1.', <>Gezählt wird weiter 1, 2, 3. Angezeigt wird A, B, C.</>],
  start: [
    <>
      <code>start</code> legt die erste Nummer fest. Danach geht es normal weiter.
    </>,
    <>
      <code>start</code> bleibt eine Zahl: Aus der 4 wird in der Anzeige ein D.
    </>,
  ],
  reversed: [
    <>
      <code>reversed</code> dreht nur die Nummern. „Build“ bleibt der erste Eintrag.
    </>,
    <>
      <code>reversed</code> dreht nur die Nummern: C, B, A. „Build“ bleibt vorn.
    </>,
  ],
  value: [
    <>
      <code>value</code> setzt die Nummer von „Tests“. „Release“ zählt ab dort weiter.
    </>,
    <>
      <code>value</code> bleibt eine Zahl: 7 wird als G angezeigt, danach kommt H.
    </>,
  ],
};

export function ListNumberPlayground() {
  const [attr, setAttr] = useState<Attr>('start');
  const [letters, setLetters] = useState(false);
  const html = listHtml(attr, letters);

  return (
    <div className="hli-mini">
      <Playground
        title="Nummern steuern"
        task={<p>Welches Attribut ändert welche Nummer?</p>}
        onReset={() => {
          setAttr('start');
          setLetters(false);
        }}
        controls={
          <>
            <Segmented
              label="Attribut"
              value={attr}
              options={[
                { value: 'none', label: 'ohne' },
                { value: 'start', label: 'start' },
                { value: 'reversed', label: 'reversed' },
                { value: 'value', label: 'value' },
              ]}
              onChange={setAttr}
            />
            <Toggle label={'type="A"'} checked={letters} onChange={setLetters} />
          </>
        }
        preview={
          <LivePreview
            title="Vorschau: nummerierte Liste"
            html={html}
            css={`${BASE}
ol{margin:0}`}
            minHeight={92}
          />
        }
        code={[{ lang: 'html', code: html }]}
        result={
          <div aria-live="polite">
            <p>{NUMBER_TEXT[attr][letters ? 1 : 0]}</p>
          </div>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. dl mit und ohne div-Gruppen                                                              */
/* ------------------------------------------------------------------------------------------ */

const DL_PLAIN = `<dl>
  <dt>Preis</dt><dd>49 €</dd>
  <dt>Farben</dt>
  <dd>Rot</dd><dd>Blau</dd>
</dl>`;

const DL_GROUPED = `<dl>
  <div>
    <dt>Preis</dt><dd>49 €</dd>
  </div>
  <div>
    <dt>Farben</dt>
    <dd>Rot</dd><dd>Blau</dd>
  </div>
</dl>`;

const DL_CSS = `${BASE}
dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(76px,1fr));gap:6px;margin:0;font-size:14px}
dl > *{padding:4px 8px;border:1px solid #b88fc4;border-radius:8px}
dt{font-weight:700}
dd{margin:0}`;

export function DlGroupPlayground() {
  const [grouped, setGrouped] = useState(false);
  const [count, setCount] = useState('–');
  const html = grouped ? DL_GROUPED : DL_PLAIN;

  const onRender = useCallback((doc: Document) => {
    setCount(String(doc.querySelector('dl')?.children.length ?? '–'));
  }, []);

  return (
    <div className="hli-mini">
      <Playground
        title="Karten aus einem dl"
        task={<p>Das CSS rahmt jedes direkte Kind von dl.</p>}
        onReset={() => setGrouped(false)}
        controls={<Toggle label="Jede Gruppe in ein div" checked={grouped} onChange={setGrouped} />}
        preview={
          <LivePreview title="Vorschau: Produktdaten als dl" html={html} css={DL_CSS} minHeight={92} onRender={onRender} />
        }
        code={[{ lang: 'html', code: html }]}
        result={
          <div aria-live="polite">
            <p>
              Direkte Kinder, im Browser gezählt: <strong>{count}</strong>.{' '}
              {grouped ? 'Name und Werte teilen sich eine Karte.' : 'Name und Wert landen in getrennten Kästen.'}
            </p>
          </div>
        }
      />
    </div>
  );
}
