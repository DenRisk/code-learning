'use client';

import { useId } from 'react';
import { Icon } from '../../Icon';
import { SimReaderPanel, useSimReader } from './sim-reader';
import '../../../../styles/demos/live-regionen.css';

const READING = [
  'Willkommen im Editor für deinen Newsletter.',
  'Heute geht es um barrierefreie Formulare.',
  'Jedes Feld braucht ein sichtbares Label.',
];

/**
 * Lektion Live-Regionen: polite gegen assertive.
 * Der simulierte Screenreader liest einen Absatz. Neue Meldungen reihen sich ein oder unterbrechen.
 * Es gibt hier keine echten Live-Regionen: Die Buttons füttern nur die Simulation.
 */
export default function PolitenessQueue() {
  const id = useId();
  const reader = useSimReader();

  const readParagraph = () => {
    reader.note('action', 'Du lässt den Absatz vorlesen');
    READING.forEach((t) => reader.say(t, 'polite', 'reading'));
  };

  const saveDraft = () => {
    reader.note('action', 'Entwurf gespeichert: Text in role="status"');
    reader.say('Entwurf gespeichert.', 'polite');
  };

  const dropConnection = () => {
    reader.note('action', 'Verbindung weg: Text in role="alert"');
    reader.say('Verbindung verloren. Änderungen werden nicht gespeichert.', 'assertive');
  };

  return (
    <section className="gb not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="play" size={14} /> Ausprobieren
          </p>
          <h3 id={`${id}-title`} className="gb-title">
            Höflich oder sofort: die Warteschlange
          </h3>
        </div>
      </header>

      <div className="gb-task">
        <p>
          Lass zuerst den Absatz vorlesen. Löse dann, während noch gelesen wird, beide Meldungen aus. Beobachte, wann
          welche Meldung drankommt.
        </p>
      </div>

      <div className="lr-queue-body">
        <div className="lr-stage">
          <div className="lr-control">
            <button type="button" className="lr-btn lr-btn--soft" onClick={readParagraph}>
              <Icon name="play" size={16} /> Absatz vorlesen lassen
            </button>
            <p className="lr-control-hint">Drei Sätze landen in der Warteschlange.</p>
          </div>
          <div className="lr-control">
            <button type="button" className="lr-btn" onClick={saveDraft}>
              Entwurf speichern
            </button>
            <p className="lr-control-hint">
              Meldung in <code>role="status"</code>, also höflich (<code>polite</code>): Sie stellt sich hinten an.
            </p>
          </div>
          <div className="lr-control">
            <button type="button" className="lr-btn lr-btn--alert" onClick={dropConnection}>
              Verbindung trennen
            </button>
            <p className="lr-control-hint">
              Meldung in <code>role="alert"</code>, also bestimmt (<code>assertive</code>): Sie unterbricht sofort.
            </p>
          </div>
          <button type="button" className="lr-reset" onClick={reader.reset}>
            <Icon name="reset" size={16} /> Zurücksetzen
          </button>
        </div>
        <SimReaderPanel reader={reader} showQueue emptyHint="Starte mit „Absatz vorlesen lassen“." />
      </div>

      <div className="gb-note">
        <strong>Was du siehst:</strong> „Entwurf gespeichert“ wartet, bis der Absatz fertig ist. Die Verbindungswarnung
        bricht den aktuellen Satz ab. Deshalb gilt: <code>role="status"</code> für fast alles,{' '}
        <code>role="alert"</code> nur für echte Probleme. Vereinfacht: Echte Screenreader gehen mit der Warteschlange je
        nach Programm etwas anders um.
      </div>
    </section>
  );
}
