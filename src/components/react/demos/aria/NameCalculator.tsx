'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { announce, getName } from '../../../../lib/a11y';
import { Icon } from '../../Icon';
import '../../../../styles/demos/aria.css';

type SourceKey = 'labelledby' | 'label' | 'content' | 'title';

const SOURCES: { key: SourceKey; attr: string; help: string; field: string }[] = [
  { key: 'labelledby', attr: 'aria-labelledby', help: 'Verweist per ID auf sichtbaren Text, hier auf die Zeile über dem Button.', field: 'Text des verknüpften Elements' },
  { key: 'label', attr: 'aria-label', help: 'Unsichtbarer Text direkt am Element. Sehende bekommen ihn nie zu Gesicht.', field: 'Wert von aria-label' },
  { key: 'content', attr: 'Inhalt', help: 'Der sichtbare Text im Button. Zählt, weil ein Button seinen Namen aus dem Inhalt holen darf.', field: 'Sichtbarer Button-Text' },
  { key: 'title', attr: 'title', help: 'Tooltip beim Überfahren mit der Maus. Nur eine Notlösung.', field: 'Wert von title' },
];

/** Welche Quelle aus getName() gehört zu welchem Schalter? */
const SOURCE_TO_KEY: Record<string, SourceKey> = {
  'aria-labelledby': 'labelledby',
  'aria-label': 'label',
  Inhalt: 'content',
  title: 'title',
};

type StepState = 'winner' | 'overruled' | 'off' | 'empty';

const STATUS: Record<StepState, { text: string; icon: 'check' | 'cross' | 'close' | 'alert' }> = {
  winner: { text: 'gewinnt', icon: 'check' },
  overruled: { text: 'überstimmt', icon: 'cross' },
  off: { text: 'aus', icon: 'close' },
  empty: { text: 'leer, zählt nicht', icon: 'alert' },
};

/**
 * Lektion ARIA: Rechner für den zugänglichen Namen.
 * Die Vorschau ist ein echter Button. Den Namen berechnet getName() aus src/lib/a11y.ts,
 * vereinfacht nach der Reihenfolge aus der APG.
 */
export default function NameCalculator() {
  const id = useId();
  const refId = `${id}-ref`;
  const btnRef = useRef<HTMLButtonElement>(null);

  const [on, setOn] = useState<Record<SourceKey, boolean>>({ labelledby: false, label: true, content: true, title: true });
  const [text, setText] = useState<Record<SourceKey, string>>({
    labelledby: 'Warenkorb öffnen',
    label: 'Einkaufswagen',
    content: 'Warenkorb',
    title: 'Zum Warenkorb',
  });
  // Startwert passend zu den Voreinstellungen, damit vor dem Hydrieren nichts Falsches dasteht
  const [result, setResult] = useState<{ name: string; source: string; spoken: string }>({
    name: 'Einkaufswagen',
    source: 'aria-label',
    spoken: 'Einkaufswagen, Schalter',
  });

  // Nach jedem Rendern den Namen am echten DOM-Element neu berechnen
  useEffect(() => {
    const btn = btnRef.current;
    if (!btn) return;
    const { name, source } = getName(btn);
    setResult({ name, source, spoken: announce(btn) });
  }, [on, text]);

  const winner = SOURCE_TO_KEY[result.source];

  const stateOf = (key: SourceKey): StepState => {
    if (!on[key]) return 'off';
    if (!text[key].trim()) return 'empty';
    return key === winner ? 'winner' : 'overruled';
  };

  const warnings = buildWarnings(on, text, result.name, winner);

  return (
    <section className="ar-calc not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <p className="ar-calc-kicker">
        <Icon name="play" size={14} /> Ausprobieren
      </p>
      <h3 id={`${id}-title`} className="ar-calc-title">
        Welcher Name gewinnt?
      </h3>
      <p className="ar-calc-intro">
        Schalte die vier Quellen an oder aus und ändere ihre Texte. Die Liste ist nach Rang sortiert: Die erste Quelle, die
        einen Text liefert, wird zum Namen. Alles darunter wird ignoriert.
      </p>

      <div className="ar-calc-grid">
        <fieldset>
          <legend className="sr-only">Quellen für den Namen, nach Rang sortiert</legend>
          <ol className="ar-steps">
            {SOURCES.map((s, i) => {
              const state = stateOf(s.key);
              const st = STATUS[state];
              const inputId = `${id}-${s.key}`;
              const helpId = `${id}-${s.key}-help`;
              return (
                <li key={s.key} className="ar-step" data-state={state}>
                  <span className="ar-step-rank" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className="ar-step-head">
                    <label className="ar-step-toggle">
                      <input
                        type="checkbox"
                        checked={on[s.key]}
                        aria-describedby={helpId}
                        onChange={(e) => setOn((prev) => ({ ...prev, [s.key]: e.target.checked }))}
                      />
                      <span>
                        <span className="sr-only">Rang {i + 1}: </span>
                        {s.attr}
                      </span>
                    </label>
                    <span className="ar-step-status">
                      <Icon name={st.icon} size={15} strokeWidth={2.5} />
                      {st.text}
                    </span>
                  </div>
                  <div className="ar-step-body">
                    <label htmlFor={inputId} className="sr-only">
                      {s.field}
                    </label>
                    <input
                      id={inputId}
                      type="text"
                      className="ar-step-input"
                      value={text[s.key]}
                      spellCheck={false}
                      autoComplete="off"
                      onChange={(e) => setText((prev) => ({ ...prev, [s.key]: e.target.value }))}
                    />
                    <p id={helpId} className="ar-step-help">
                      {s.help}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </fieldset>

        <div className="ar-calc-side">
          <div className="ar-calc-stage" data-a11y-demo="bad">
            <span className="ar-calc-stage-label" aria-hidden="true">
              Vorschau
            </span>
            <p className="ar-calc-ref">
              <span id={refId}>{text.labelledby}</span>
              <code>Ziel von aria-labelledby</code>
            </p>
            <button
              ref={btnRef}
              type="button"
              className="ar-calc-btn"
              aria-labelledby={on.labelledby ? refId : undefined}
              aria-label={on.label ? text.label : undefined}
              title={on.title ? text.title : undefined}
            >
              <CartIcon />
              {on.content && <span>{text.content}</span>}
            </button>
          </div>

          <div className="ar-calc-result">
            <p className="ar-calc-result-title">
              <Icon name="speaker" size={16} /> Berechneter Name
            </p>
            <p className="ar-calc-name" data-empty={!result.name}>
              {result.name ? `„${result.name}“` : 'kein Name'}
            </p>
            <p className="ar-calc-source">
              {result.source ? (
                <>
                  Quelle: <strong>{result.source}</strong>
                </>
              ) : (
                'Keine Quelle liefert Text.'
              )}
            </p>
            <p className="ar-calc-spoken">
              <span>So ungefähr klingt es beim Fokussieren:</span>„{result.spoken}“
            </p>
          </div>

          <ul className="ar-calc-warnings" aria-label="Prüfergebnis">
            {warnings.map((w) => (
              <li key={w.text} data-kind={w.kind}>
                <Icon name={w.kind === 'ok' ? 'check' : 'alert'} size={16} strokeWidth={2.5} />
                <span>{w.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="ar-calc-foot">
        Vereinfacht. Den echten Namen zeigen dir die DevTools: in Chrome und Edge unter Elements, Tab „Accessibility“.
      </p>
    </section>
  );
}

function buildWarnings(on: Record<SourceKey, boolean>, text: Record<SourceKey, string>, name: string, winner: SourceKey | undefined) {
  const out: { kind: 'ok' | 'warn'; text: string }[] = [];
  const visible = on.content ? text.content.trim() : '';

  if (!name) {
    out.push({ kind: 'warn', text: 'Kein Name: Der Screenreader sagt nur „Schalter“. Das verstößt gegen 4.1.2 Name, Rolle, Wert.' });
    return out;
  }
  if (visible && winner !== 'content') {
    const n = name.toLowerCase();
    const v = visible.toLowerCase();
    if (!n.includes(v)) {
      out.push({
        kind: 'warn',
        text: `Sichtbar steht „${visible}“, der Name lautet „${name}“. Wer per Sprache „Klicke ${visible}“ sagt, trifft nichts. Das verstößt gegen 2.5.3 Beschriftung im Namen.`,
      });
    } else if (!n.startsWith(v)) {
      out.push({ kind: 'warn', text: `Der sichtbare Text steckt im Namen, aber nicht am Anfang. Erlaubt, besser ist er vorne.` });
    }
  }
  if (winner === 'title') {
    out.push({ kind: 'warn', text: 'Der Name kommt nur aus title. Das ist eine Notlösung, die APG rät davon ab.' });
  }
  if (on.labelledby && on.label && text.labelledby.trim() && text.label.trim()) {
    out.push({ kind: 'warn', text: 'aria-labelledby und aria-label gleichzeitig: aria-label ist hier toter Code.' });
  }
  if (!visible && (winner === 'label' || winner === 'labelledby')) {
    out.push({ kind: 'ok', text: 'Icon-Button ohne sichtbaren Text: Hier ist ein Name per ARIA genau richtig.' });
  }
  if (out.length === 0) {
    out.push({ kind: 'ok', text: 'Alles in Ordnung: Der Button hat einen Namen, und der passt zum sichtbaren Text.' });
  }
  return out;
}

function CartIcon() {
  return (
    <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 8H6.2" />
      <circle cx="9.5" cy="19" r="1.4" />
      <circle cx="17" cy="19" r="1.4" />
    </svg>
  );
}
