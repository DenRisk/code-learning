'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { Toggle } from '@/components/playground/controls';
import { getName } from '../../../../lib/a11y';
import { Icon } from '../../Icon';
import '../../../../styles/demos/aria.css';

type SourceKey = 'labelledby' | 'label' | 'content' | 'title';

/** Nach Rang sortiert. `source` ist der Name der Quelle in getName(). */
const SOURCES: { key: SourceKey; attr: string; source: string; text: string }[] = [
  { key: 'labelledby', attr: 'aria-labelledby', source: 'aria-labelledby', text: 'Warenkorb öffnen' },
  { key: 'label', attr: 'aria-label', source: 'aria-label', text: 'Einkaufswagen' },
  { key: 'content', attr: 'Sichtbarer Text', source: 'Inhalt', text: 'Warenkorb' },
  { key: 'title', attr: 'title', source: 'title', text: 'Zum Warenkorb' },
];
const TEXT = Object.fromEntries(SOURCES.map((s) => [s.key, s.text])) as Record<SourceKey, string>;

const START: Record<SourceKey, boolean> = { labelledby: false, label: true, content: true, title: true };

const STATUS = {
  winner: { text: 'gewinnt', icon: 'check' },
  overruled: { text: 'überstimmt', icon: 'cross' },
  off: { text: 'aus', icon: 'close' },
} as const;

/**
 * Lektion ARIA: Woher ein Button seinen Namen bekommt.
 * Die Vorschau ist ein echter Button. Den Namen berechnet getName() aus src/lib/a11y.ts,
 * vereinfacht nach der Reihenfolge aus der APG.
 */
export default function NameCalculator() {
  const refId = `${useId()}-ref`;
  const btnRef = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(START);
  // Startwert passend zu den Voreinstellungen, damit vor dem Hydrieren nichts Falsches dasteht
  const [result, setResult] = useState({ name: TEXT.label, source: 'aria-label' });

  // Nach jeder Änderung den Namen am echten DOM-Element neu berechnen
  useEffect(() => {
    if (btnRef.current) setResult(getName(btnRef.current));
  }, [on]);

  const winner = SOURCES.find((s) => s.source === result.source);
  return (
    <MiniPlayground
      title="Welcher Name gewinnt?"
      task="Schalte Quellen an und aus. Die oberste, die an ist, gewinnt."
      onReset={() => setOn(START)}
      result={
        <>
          <strong>{winner ? `Name: „${result.name}“.` : 'Kein Name.'}</strong> {comment(on, result.name, winner?.key)}
        </>
      }
      details={[
        {
          label: 'Die vier Quellen',
          content: (
            <>
              <p>
                <code>aria-labelledby</code> verweist per ID auf sichtbaren Text, in der Vorschau auf die Zeile neben dem Button.
              </p>
              <p>
                <code>aria-label</code> ist unsichtbarer Text direkt am Element. Sehende bekommen ihn nie zu Gesicht.
              </p>
              <p>Der sichtbare Text zählt, weil ein Button seinen Namen aus dem Inhalt holen darf.</p>
              <p>
                <code>title</code> ist der Tooltip beim Überfahren mit der Maus. Eine leere Quelle zählt nie.
              </p>
            </>
          ),
        },
      ]}
    >
      <div className="ar-name-stage" data-a11y-demo="bad">
        <button
          ref={btnRef}
          type="button"
          className="ar-name-btn"
          aria-labelledby={on.labelledby ? refId : undefined}
          aria-label={on.label ? TEXT.label : undefined}
          title={on.title ? TEXT.title : undefined}
        >
          <CartIcon />
          {on.content && <span>{TEXT.content}</span>}
        </button>
        <span id={refId} className="ar-name-ref">
          {TEXT.labelledby}
        </span>
      </div>
      <ol className="ar-name-list" aria-label="Quellen für den Namen, nach Rang sortiert">
        {SOURCES.map((s) => {
          const state = !on[s.key] ? 'off' : s === winner ? 'winner' : 'overruled';
          const st = STATUS[state];
          return (
            <li key={s.key} data-state={state}>
              <Toggle label={s.attr} hint={`„${s.text}“`} checked={on[s.key]} onChange={(v) => setOn((prev) => ({ ...prev, [s.key]: v }))} />
              <span className="ar-name-status">
                <Icon name={st.icon} size={15} strokeWidth={2.5} />
                {st.text}
              </span>
            </li>
          );
        })}
      </ol>
    </MiniPlayground>
  );
}

/** Die wichtigste Folge der aktuellen Auswahl */
function comment(on: Record<SourceKey, boolean>, name: string, winner: SourceKey | undefined): ReactNode {
  if (!winner) return 'Der Screenreader sagt nur „Schalter“.';
  if (on.content && !name.toLowerCase().includes(TEXT.content.toLowerCase())) {
    return `Auf dem Button steht aber „${TEXT.content}“. Wer das per Sprache anklicken will, trifft nichts.`;
  }
  if (winner === 'title') return 'Er kommt nur aus title. Das ist eine Notlösung.';
  if (on.labelledby && on.label) return 'Das aria-label bewirkt daneben nichts.';
  if (!on.content) return 'Für einen Button nur mit Icon ist ein Name per ARIA genau richtig.';
  return 'Er passt zum sichtbaren Text. So ist es richtig.';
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
