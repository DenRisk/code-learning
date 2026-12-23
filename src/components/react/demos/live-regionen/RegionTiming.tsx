'use client';

import { useEffect, useRef, useState } from 'react';
import { LiveDemo } from './LiveDemo';
import { describeRegion, useLiveRegionObserver, type SimReader } from './sim-reader';

/**
 * Lektion Live-Regionen: der häufigste Fehler.
 * Schlecht: Die Region kommt samt Text neu ins DOM. Gut: Sie ist von Anfang an da, nur der Text ändert sich.
 * Die Regionen sind hier nur simuliert (data-sim-live), damit echte Screenreader nichts vorlesen.
 */
export default function RegionTiming() {
  return (
    <LiveDemo
      title="Erst da sein, dann ändern"
      task="Speichere die Notiz und schau, was im HTML passiert. Vergleich dann „Gut“."
      empty="Tipp auf „Notiz speichern“."
      stage={(variant, reader) => <Notes variant={variant} reader={reader} />}
      badNote="Jeder Klick fügt ein neues Element samt Text ein. Das ist keine Änderung in einer bekannten Region."
      goodNote="Das leere Element steht schon beim Laden da. Der Klick ändert nur seinen Text, und das wird angesagt."
    />
  );
}

const now = () => new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function Notes({ variant, reader }: { variant: 'bad' | 'good'; reader: SimReader }) {
  const appRef = useRef<HTMLDivElement>(null);
  const [saves, setSaves] = useState(0);
  const [message, setMessage] = useState('');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useLiveRegionObserver(appRef, {
    onChange: (region, text, priority) => {
      reader.note('change', `neuer Text in ${describeRegion(region)}`);
      reader.say(text, priority);
    },
    onInserted: (region) => {
      reader.note('missed', `${describeRegion(region)} ist samt Text neu. Viele Screenreader schweigen.`);
    },
  });

  const save = () => {
    reader.action('„Notiz speichern“');
    const text = `Gespeichert um ${now()}`;
    setSaves((n) => n + 1);
    if (variant === 'bad') {
      setMessage(text);
    } else {
      // Erst leeren, dann setzen: hilft, wenn dieselbe Meldung zweimal kommt
      setMessage('');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(text), 60);
    }
  };

  // So sähe das echte Markup aus
  const dom =
    variant === 'bad'
      ? saves === 0
        ? '<!-- noch nichts da -->'
        : `<p role="status">${message}</p>\n<!-- jedes Mal neu -->`
      : `<p role="status">${message}</p>\n<!-- ${saves === 0 ? 'schon da, noch leer' : 'nur der Text ist neu'} -->`;

  return (
    <>
      <div ref={appRef}>
        <button type="button" className="lr-btn" onClick={save}>
          Notiz speichern
        </button>
        <div className="lr-saved-slot">
          {variant === 'bad' ? (
            saves > 0 && (
              // key wechselt: React baut das Element bei jedem Klick neu
              <p key={saves} className="lr-saved" data-sim-live="polite" data-sim-label='role="status"'>
                {message}
              </p>
            )
          ) : (
            <p className="lr-saved" data-sim-live="polite" data-sim-label='role="status"'>
              {message}
            </p>
          )}
        </div>
      </div>
      <div className="lr-dom">
        <p className="lr-dom-title">HTML dazu</p>
        <pre className="lr-dom-code">
          <code>{dom}</code>
        </pre>
      </div>
    </>
  );
}
