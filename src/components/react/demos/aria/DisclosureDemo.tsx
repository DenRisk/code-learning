'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import GoodBadStage from '../../GoodBadStage';
import { Icon } from '../../Icon';
import '../../../../styles/demos/aria.css';

const FAQ = [
  { q: 'Wie lange dauert der Versand?', a: 'In der Regel zwei bis drei Werktage innerhalb Deutschlands.' },
  { q: 'Kann ich meine Bestellung zurückgeben?', a: 'Ja, innerhalb von 30 Tagen. Das Rücksendeetikett liegt dem Paket bei.' },
  { q: 'Welche Zahlungsarten gibt es?', a: 'Rechnung, Lastschrift und Kreditkarte.' },
];

/**
 * Lektion ARIA: Ein FAQ-Akkordeon, einmal aus divs mit halbem ARIA,
 * einmal nach APG mit Button, aria-expanded und aria-controls.
 */
export default function DisclosureDemo() {
  return (
    <GoodBadStage
      title="Akkordeon: div mit Rolle oder echter Button?"
      inspector="announce"
      task={
        <p>
          Beide Varianten sehen gleich aus. Klicke einmal in die Bühne und gehe dann mit <kbd>Tab</kbd> durch die Fragen.
          Öffne eine Frage mit <kbd>Enter</kbd> oder der <kbd>Leertaste</kbd>. Rechts siehst du, was ein Screenreader
          ungefähr vorliest.
        </p>
      }
      bad={<BadFaq />}
      good={<GoodFaq />}
      badNote={
        <>
          Die ersten zwei Fragen sind <code>&lt;div role="button" tabindex="0"&gt;</code>. Der Screenreader sagt zwar
          „Schalter“, aber <kbd>Enter</kbd> und <kbd>Leertaste</kbd> tun nichts, und ob die Antwort offen ist, erfährt
          niemand. Die dritte Frage ist ein <code>&lt;div&gt;</code> mit Klick-Handler: Per Tastatur kommst du gar nicht
          hin. Die Rolle ist ein Versprechen, das hier keiner einlöst.
        </>
      }
      goodNote={
        <>
          Jede Frage ist ein <code>&lt;button&gt;</code> in einer Überschrift. Fokus, <kbd>Enter</kbd> und{' '}
          <kbd>Leertaste</kbd> gibt es gratis. <code>aria-expanded</code> meldet „eingeklappt“ oder „ausgeklappt“,{' '}
          <code>aria-controls</code> zeigt auf die Antwort. Die Antwort ist mit <code>hidden</code> versteckt, solange sie
          zu ist.
        </>
      }
    />
  );
}

function BadFaq() {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [hint, setHint] = useState('');

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  // Kein echter Tastatur-Handler: Wir zeigen nur, dass der Tastendruck ins Leere geht.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      setHint(`Du hast ${e.key === 'Enter' ? 'Enter' : 'die Leertaste'} gedrückt. Nichts passiert: Das div hat keinen Tastatur-Handler.`);
    }
  };

  return (
    <>
      <div className="ar-faq">
        {FAQ.map((item, i) => {
          const isOpen = open.has(i);
          // Absichtlich falsch: Frage 1 und 2 mit Rolle, aber ohne Tastatur. Frage 3 nur mit Klick.
          const fakeButton = i < 2 ? { role: 'button', tabIndex: 0, onKeyDown: onKey } : {};
          return (
            <div key={i} className="ar-faq-item">
              <div {...fakeButton} className="ar-faq-q" data-open={isOpen} onClick={() => toggle(i)}>
                <span>{item.q}</span>
                <Icon name="chevronDown" size={20} className="ar-faq-chevron" />
              </div>
              {isOpen && <div className="ar-faq-a">{item.a}</div>}
            </div>
          );
        })}
      </div>
      <p className="ar-faq-hint" aria-live="off">
        {hint}
      </p>
    </>
  );
}

function GoodFaq() {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const lastToggled = useRef<HTMLButtonElement | null>(null);
  const id = useId();

  const toggle = (i: number, btn: HTMLButtonElement) => {
    lastToggled.current = btn;
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  // Echte Screenreader melden den neuen Zustand sofort. Damit der Inspector das auch zeigt,
  // stoßen wir ihn mit einem künstlichen focusin an. Der echte Fokus bewegt sich dabei nicht.
  useEffect(() => {
    const btn = lastToggled.current;
    if (btn && document.activeElement === btn) {
      btn.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    }
  }, [open]);

  return (
    <div className="ar-faq">
      {FAQ.map((item, i) => {
        const isOpen = open.has(i);
        const buttonId = `${id}-button-${i}`;
        const panelId = `${id}-panel-${i}`;
        return (
          <div key={i} className="ar-faq-item">
            <h4 className="ar-faq-h">
              <button
                type="button"
                id={buttonId}
                className="ar-faq-q"
                data-open={isOpen}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={(e) => toggle(i, e.currentTarget)}
              >
                <span>{item.q}</span>
                <Icon name="chevronDown" size={20} className="ar-faq-chevron" />
              </button>
            </h4>
            {/* Panel bleibt im DOM, damit aria-controls immer eine gültige ID findet */}
            <div id={panelId} role="region" aria-labelledby={buttonId} className="ar-faq-a" hidden={!isOpen}>
              {item.a}
            </div>
          </div>
        );
      })}
    </div>
  );
}
