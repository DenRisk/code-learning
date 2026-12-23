'use client';

import { useId, useState } from 'react';
import { MiniGoodBad } from '@/components/playground/MiniGoodBad';
import { Icon } from '../../Icon';
import '../../../../styles/demos/aria.css';

const FAQ = [
  { q: 'Wann kommt mein Paket?', a: 'Zwei bis drei Werktage.' },
  { q: 'Kann ich es zurückgeben?', a: 'Ja, innerhalb von 30 Tagen.' },
  { q: 'Wie kann ich zahlen?', a: 'Rechnung und Kreditkarte.' },
];

/**
 * Lektion ARIA: Ein FAQ-Akkordeon, einmal aus divs mit halbem ARIA,
 * einmal nach APG mit Button, aria-expanded und aria-controls.
 */
export default function DisclosureDemo() {
  return (
    <MiniGoodBad
      title="div oder echter Button?"
      task="Geh mit Tab durch die Fragen und öffne eine mit Enter. Vergleich dann „Gut“."
      bad={<BadFaq />}
      good={<GoodFaq />}
      badNote={
        <>
          „Schalter“ ist ein leeres Versprechen: Enter tut nichts, ob offen oder zu, sagt niemand. Frage 3 erreicht Tab
          gar nicht.
        </>
      }
      goodNote={
        <>
          Ein echter <code>&lt;button&gt;</code>: Fokus und Enter gibt es gratis. <code>aria-expanded</code> meldet den
          Zustand.
        </>
      }
      details={[
        {
          label: 'So sind sie gebaut',
          content: (
            <>
              <p>
                <strong>Schlecht:</strong> Frage 1 und 2 sind <code>{'<div role="button" tabindex="0">'}</code> ohne
                Tastatur-Code. Frage 3 ist ein <code>&lt;div&gt;</code>, das nur auf Klicks reagiert.
              </p>
              <p>
                <strong>Gut:</strong> Jede Frage ist ein Button in einer Überschrift. <code>aria-controls</code> zeigt
                auf die Antwort. Sie ist mit <code>hidden</code> versteckt, solange sie zu ist.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}

function BadFaq() {
  const [open, setOpen] = useState(-1);
  return (
    <div className="ar-faq">
      {FAQ.map((item, i) => {
        const isOpen = open === i;
        // Absichtlich falsch: Frage 1 und 2 mit Rolle, aber ohne Tastatur. Frage 3 nur mit Klick.
        const fakeButton = i < 2 ? { role: 'button', tabIndex: 0 } : {};
        return (
          <div key={i} className="ar-faq-item">
            <div {...fakeButton} className="ar-faq-q" data-open={isOpen} onClick={() => setOpen(isOpen ? -1 : i)}>
              <span>{item.q}</span>
              <Icon name="chevronDown" size={20} className="ar-faq-chevron" />
            </div>
            {isOpen && <div className="ar-faq-a">{item.a}</div>}
          </div>
        );
      })}
    </div>
  );
}

function GoodFaq() {
  const [open, setOpen] = useState(-1);
  const id = useId();
  return (
    <div className="ar-faq">
      {FAQ.map((item, i) => {
        const isOpen = open === i;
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
                onClick={() => setOpen(isOpen ? -1 : i)}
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
