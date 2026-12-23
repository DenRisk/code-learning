'use client';

import { useEffect, useRef, useState } from 'react';
import { LiveDemo } from './LiveDemo';
import { describeRegion, useLiveRegionObserver, type SimReader } from './sim-reader';

/**
 * Lektion Live-Regionen: „In den Warenkorb“ ohne und mit role="status".
 * Darunter zeigt ein simulierter Screenreader mit Zeitstempeln, was ankommt.
 */
export default function CartAnnounce() {
  return (
    <LiveDemo
      title="In den Warenkorb: Hört man das?"
      task="Leg den Rucksack in den Warenkorb. Was bekommt der Screenreader mit?"
      empty="Tipp auf „In den Warenkorb“."
      stage={(variant, reader) => <Shop variant={variant} reader={reader} />}
      badNote="Zahl und Toast sieht man nur. Ohne Live-Region bleibt es still, und nach 3 Sekunden ist der Toast weg."
      goodNote={
        <>
          Die Meldung steht in einem <code>role="status"</code>. Sie wird angesagt und bleibt, bis du sie schließt.
        </>
      }
    />
  );
}

function Shop({ variant, reader }: { variant: 'bad' | 'good'; reader: SimReader }) {
  const shopRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const [count, setCount] = useState(0);
  const [toast, setToast] = useState(false);
  const [message, setMessage] = useState('');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  const later = (fn: () => void, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(fn, ms);
  };

  useLiveRegionObserver(shopRef, {
    onChange: (region, text, priority) => {
      reader.note('change', `neuer Text in ${describeRegion(region)}`);
      reader.say(text, priority);
    },
  });

  const add = () => {
    const next = count + 1;
    setCount(next);
    reader.action('„In den Warenkorb“');
    if (variant === 'bad') {
      // Nur optisch: Toast erscheint als neues Element und verschwindet von selbst
      setToast(true);
      later(() => setToast(false), 3000);
    } else {
      // Region bleibt, nur der Text wechselt. Erst leeren, dann neu setzen.
      setMessage('');
      later(() => setMessage(`Rucksack liegt im Warenkorb. Jetzt ${next} Artikel.`), 60);
    }
  };

  return (
    <div ref={shopRef} className="lr-shop">
      <div className="lr-product">
        <div className="lr-product-img" aria-hidden="true">
          <svg viewBox="28 8 64 78" width="34" height="42">
            <rect x="34" y="18" width="52" height="64" rx="16" fill="#6b2a8c" />
            <rect x="42" y="46" width="36" height="26" rx="8" fill="#ff8a5b" />
            <path d="M48 18c0-8 24-8 24 0" fill="none" stroke="#2a1236" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <p className="lr-product-name">Rucksack 28 L</p>
          <p className="lr-product-price">89,00 €</p>
        </div>
        <span className="lr-cart">
          <CartIcon />
          <span className="lr-cart-count" aria-hidden={variant === 'good' ? 'true' : undefined}>
            {count}
          </span>
          {variant === 'good' && <span className="sr-only">Warenkorb: {count} Artikel</span>}
        </span>
      </div>

      <button ref={addRef} type="button" className="lr-btn" onClick={add}>
        In den Warenkorb
      </button>

      <div className="lr-toast-slot">
        {variant === 'bad' ? (
          toast && <div className="lr-toast lr-toast--bad">Im Warenkorb!</div>
        ) : (
          <div className={message ? 'lr-toast' : undefined}>
            <p role="status">{message}</p>
            {message && (
              <button
                type="button"
                className="lr-toast-close"
                onClick={() => {
                  setMessage('');
                  // Der Schließen-Button verschwindet. Fokus zurück, statt ihn ins Leere fallen zu lassen.
                  addRef.current?.focus();
                }}
              >
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M7 7l10 10M17 7 7 17" />
                </svg>
                <span className="sr-only">Meldung schließen</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function CartIcon() {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 4h2l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2" />
      <circle cx="9.5" cy="19.5" r="1.3" />
      <circle cx="17" cy="19.5" r="1.3" />
    </svg>
  );
}
