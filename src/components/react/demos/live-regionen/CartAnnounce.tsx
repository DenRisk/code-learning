'use client';

import { useEffect, useRef, useState } from 'react';
import GoodBadStage from '../../GoodBadStage';
import { SimReaderPanel, describeRegion, useLiveRegionObserver, useSimReader } from './sim-reader';
import '../../../../styles/demos/live-regionen.css';

/**
 * Lektion Live-Regionen: „In den Warenkorb“ ohne und mit role="status".
 * Rechts zeigt ein simulierter Screenreader mit Zeitstempeln, was ankommt.
 */
export default function CartAnnounce() {
  return (
    <GoodBadStage
      title="In den Warenkorb: Hört man das?"
      inspector="none"
      task={
        <p>
          Lege den Rucksack ein paar Mal in den Warenkorb, mit Maus oder Tastatur. Rechts siehst du mit Zeitstempel, was
          ein Screenreader daraus macht. Danach wechselst du die Variante.
        </p>
      }
      bad={<Shop variant="bad" />}
      good={<Shop variant="good" />}
      badNote={
        <>
          Die Zahl am Warenkorb springt und ein Toast blinkt kurz auf. Beides ist nur zu sehen. Es gibt keine
          Live-Region, also bleibt der Screenreader stumm. Der Toast verschwindet nach 3 Sekunden, wer langsam liest,
          verpasst ihn.
        </>
      }
      goodNote={
        <>
          Die Meldung steht in einem <code>role="status"</code>, das von Anfang an im DOM ist. Nur der Text ändert sich,
          also wird er höflich angesagt. Die Meldung bleibt stehen, bis du sie schließt. Diese Region ist echt: Mit einem
          Screenreader hörst du die kurze Meldung nach deinem Klick auch wirklich.
        </>
      }
    />
  );
}

function Shop({ variant }: { variant: 'bad' | 'good' }) {
  const reader = useSimReader();
  const shopRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const [count, setCount] = useState(0);
  const [toast, setToast] = useState(false);
  const [message, setMessage] = useState('');
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useLiveRegionObserver(shopRef, {
    onChange: (region, text, priority) => {
      reader.note('change', `Text in ${describeRegion(region)} ändert sich`);
      reader.say(text, priority);
    },
  });

  const add = () => {
    const next = count + 1;
    setCount(next);
    reader.action('Du aktivierst „In den Warenkorb“');
    if (variant === 'bad') {
      // Nur optisch: Toast erscheint als neues Element und verschwindet von selbst
      setToast(true);
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      later(() => setToast(false), 3000);
    } else {
      // Region bleibt, nur der Text wechselt. Erst leeren, dann neu setzen.
      setMessage('');
      later(() => setMessage(`Rucksack liegt im Warenkorb. Jetzt ${next} Artikel.`), 60);
    }
  };

  return (
    <div className="lr-split">
      <div ref={shopRef} className="lr-shop">
        <div className="lr-shop-head">
          <span className="lr-shop-name">Wanderladen</span>
          <span className="lr-cart">
            <CartIcon />
            <span className="lr-cart-count" aria-hidden={variant === 'good' ? 'true' : undefined}>
              {count}
            </span>
            {variant === 'good' && <span className="sr-only">Warenkorb: {count} Artikel</span>}
          </span>
        </div>

        <div className="lr-product">
          <div className="lr-product-img" aria-hidden="true">
            <svg viewBox="0 0 120 90" width="96" height="72">
              <rect x="34" y="18" width="52" height="64" rx="16" fill="#6b2a8c" />
              <rect x="42" y="46" width="36" height="26" rx="8" fill="#ff8a5b" />
              <path d="M48 18c0-8 24-8 24 0" fill="none" stroke="#2a1236" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <p className="lr-product-name">Wanderrucksack 28 L</p>
            <p className="lr-product-price">89,00 €</p>
          </div>
        </div>

        <button ref={addRef} type="button" className="lr-btn" onClick={add}>
          In den Warenkorb
        </button>

        {variant === 'bad' ? (
          <div className="lr-toast-slot">{toast && <div className="lr-toast lr-toast--bad">Im Warenkorb!</div>}</div>
        ) : (
          <div className="lr-toast-slot">
            <div className={message ? 'lr-toast' : undefined}>
              <p role="status" className="lr-toast-text">
                {message}
              </p>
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
          </div>
        )}
      </div>

      <SimReaderPanel reader={reader} emptyHint="Klicke auf „In den Warenkorb“." />
    </div>
  );
}

function CartIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 4h2l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2" />
      <circle cx="9.5" cy="19.5" r="1.3" />
      <circle cx="17" cy="19.5" r="1.3" />
    </svg>
  );
}
