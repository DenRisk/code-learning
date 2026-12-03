'use client';

import { useEffect, useId, useRef, useState } from 'react';
import GoodBadStage from '../../GoodBadStage';
import { SimReaderPanel, describeRegion, useLiveRegionObserver, useSimReader } from './sim-reader';
import '../../../../styles/demos/live-regionen.css';

/**
 * Lektion Live-Regionen: der häufigste Fehler.
 * Schlecht: Die Region kommt samt Text neu ins DOM. Gut: Sie ist von Anfang an da, nur der Text ändert sich.
 * Die Regionen sind hier nur simuliert (data-sim-live), damit echte Screenreader nichts vorlesen.
 */
export default function RegionTiming() {
  return (
    <GoodBadStage
      title="Erst da sein, dann ändern"
      inspector="none"
      task={
        <p>
          Klicke ein paar Mal auf „Notiz speichern“. Die DOM-Ansicht zeigt, was im HTML passiert. Rechts siehst du, ob der
          simulierte Screenreader etwas ansagt. Die Regionen hier sind nur nachgebaut, damit dein echter Screenreader
          ruhig bleibt.
        </p>
      }
      bad={<Notes variant="bad" />}
      good={<Notes variant="good" />}
      badNote={
        <>
          Bei jedem Klick wird ein neues <code>&lt;p role="status"&gt;</code> mitsamt Text eingefügt. Für den
          Screenreader ist das keine Änderung einer beobachteten Region, sondern einfach ein neues Element. Viele
          Screenreader sagen dann nichts.
        </>
      }
      goodNote={
        <>
          Das leere <code>&lt;p role="status"&gt;</code> steht schon beim Laden im DOM. Beim Klick ändert sich nur sein
          Text. Das ist ein echtes Update, und es wird angesagt. Vorher kurz leeren hilft, wenn dieselbe Meldung zweimal
          kommt.
        </>
      }
    />
  );
}

const now = () => new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function Notes({ variant }: { variant: 'bad' | 'good' }) {
  const id = useId();
  const reader = useSimReader();
  const appRef = useRef<HTMLDivElement>(null);
  const [saves, setSaves] = useState(0);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('Milch, Brot, Kaffee');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useLiveRegionObserver(appRef, {
    onChange: (region, text, priority) => {
      reader.note('change', `Text in ${describeRegion(region)} ändert sich`);
      reader.say(text, priority);
    },
    onInserted: (region) => {
      reader.note('missed', `${describeRegion(region)} kam samt Text neu ins DOM. Viele Screenreader schweigen hier.`);
    },
  });

  const save = () => {
    reader.action('Du aktivierst „Notiz speichern“');
    const text = `Gespeichert um ${now()}`;
    if (variant === 'bad') {
      setSaves((n) => n + 1);
      setMessage(text);
    } else {
      setSaves((n) => n + 1);
      setMessage('');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(text), 60);
    }
  };

  // So sähe das echte Markup aus
  const dom =
    variant === 'bad'
      ? saves === 0
        ? '<!-- noch kein Element im DOM -->'
        : `<p role="status">${message}</p>\n<!-- bei jedem Klick neu eingefügt -->`
      : `<p role="status">${message}</p>\n<!-- ${saves === 0 ? 'von Anfang an da, noch leer' : 'dasselbe Element, nur der Text ist neu'} -->`;

  return (
    <div className="lr-split">
      <div className="lr-notes">
        <div ref={appRef} className="lr-notes-app">
          <label htmlFor={`${id}-note`} className="lr-label">
            Einkaufsnotiz
          </label>
          <textarea id={`${id}-note`} className="lr-textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="button" className="lr-btn" onClick={save}>
            Notiz speichern
          </button>
          <div className="lr-saved-slot">
            {variant === 'bad'
              ? saves > 0 && (
                  // key wechselt: React baut das Element bei jedem Klick neu
                  <p key={saves} className="lr-saved" data-sim-live="polite" data-sim-label='role="status"'>
                    {message}
                  </p>
                )
              : (
                  <p className="lr-saved" data-sim-live="polite" data-sim-label='role="status"'>
                    {message}
                  </p>
                )}
          </div>
        </div>
        <div className="lr-dom">
          <p className="lr-dom-title">DOM-Ansicht</p>
          <pre className="lr-dom-code">
            <code>{dom}</code>
          </pre>
        </div>
      </div>
      <SimReaderPanel reader={reader} emptyHint="Klicke auf „Notiz speichern“." />
    </div>
  );
}
