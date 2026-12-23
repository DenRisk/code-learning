'use client';

import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { SimLog, SimQueuePanel, useSimReader } from './sim-reader';
import '../../../../styles/demos/live-regionen.css';

const READING = ['Willkommen im Newsletter-Editor.', 'Heute geht es um Formulare.', 'Jedes Feld braucht ein Label.'];

/**
 * Lektion Live-Regionen: polite gegen assertive.
 * Der simulierte Screenreader liest einen Absatz. Neue Meldungen reihen sich ein oder unterbrechen.
 * Es gibt hier keine echten Live-Regionen: Die Buttons füttern nur die Simulation.
 * `result` ist ein echter role="status" und ändert sich deshalb absichtlich nie.
 */
export default function PolitenessQueue() {
  const reader = useSimReader();

  return (
    <MiniPlayground
      title="Höflich oder sofort: die Warteschlange"
      task="Starte das Vorlesen und löse währenddessen beide Meldungen aus."
      result="„Entwurf gespeichert“ wartet, bis der Absatz fertig ist. „Verbindung verloren“ bricht den aktuellen Satz ab."
      details={[
        {
          label: 'Verlauf',
          content: (
            <>
              <div className="lr-reader" aria-live="off">
                <SimLog reader={reader} rows={6} empty="Noch nichts passiert." />
              </div>
              <p>Das ist ein vereinfachtes Modell. Echte Screenreader gehen mit der Warteschlange etwas unterschiedlich um.</p>
            </>
          ),
        },
      ]}
      onReset={reader.reset}
    >
      <div className="lr-actions">
        <button type="button" className="lr-btn lr-btn--soft" onClick={() => reader.read(READING)}>
          Absatz vorlesen
        </button>
        <button type="button" className="lr-btn" onClick={() => reader.say('Entwurf gespeichert.', 'polite')}>
          Entwurf speichern <small>status, höflich</small>
        </button>
        <button type="button" className="lr-btn lr-btn--alert" onClick={() => reader.say('Verbindung verloren.', 'assertive')}>
          Verbindung trennen <small>alert, sofort</small>
        </button>
      </div>
      <SimQueuePanel reader={reader} />
    </MiniPlayground>
  );
}
